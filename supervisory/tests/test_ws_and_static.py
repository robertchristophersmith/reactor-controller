import asyncio
from datetime import datetime, timedelta, timezone
import httpx
import pytest

from supervisory.app.main import app
from supervisory.app.orchestrator import Orchestrator, MAX_WS_QUEUE_SIZE, orchestrator
from supervisory.app.database import Base, SessionLocal, engine, Logs1s, Logs1m, Logs10m


@pytest.fixture(autouse=True)
def reset_db_and_buffer():
    Base.metadata.create_all(bind=engine)
    saved_buffer = list(orchestrator.live_buffer)
    saved_latest = dict(orchestrator.latest_state) if orchestrator.latest_state else {}
    orchestrator.live_buffer.clear()
    orchestrator.latest_state = {}
    with SessionLocal() as db:
        db.query(Logs10m).delete()
        db.query(Logs1m).delete()
        db.query(Logs1s).delete()
        db.commit()
    yield
    orchestrator.live_buffer.clear()
    orchestrator.live_buffer.extend(saved_buffer)
    orchestrator.latest_state = saved_latest
    with SessionLocal() as db:
        db.query(Logs10m).delete()
        db.query(Logs1m).delete()
        db.query(Logs1s).delete()
        db.commit()


def test_subscribe_sends_only_single_latest_frame_and_bounds_queue():
    async def _run():
        orch = Orchestrator()
        # Populate 300 historical packets in live_buffer (Standby state=0 avoids DB side effects)
        for i in range(300):
            await orch.handle_telemetry({
                "uptime": float(i),
                "state": 0,
                "sensors": {"weight": 1.25, "t_feed_pre": 25.0},
                "heaters": {},
                "sp": {}
            })

        assert len(orch.live_buffer) == 300
        assert orch.latest_state.get("ts", "").endswith("Z")

        # Subscribing must enqueue only 1 snapshot frame, NOT all 300 buffered items
        q = await orch.subscribe()
        assert q.qsize() == 1
        first = q.get_nowait()
        assert first["uptime"] == 299.0
        assert first["ts"].endswith("Z")

        # Slow consumer: pushing > MAX_WS_QUEUE_SIZE frames must never block and must keep newest frames
        total_extra = MAX_WS_QUEUE_SIZE + 15
        for j in range(total_extra):
            await orch.handle_telemetry({
                "uptime": float(1000 + j),
                "state": 0,
                "sensors": {"weight": 2.0},
                "heaters": {},
                "sp": {}
            })

        assert q.qsize() == MAX_WS_QUEUE_SIZE
        oldest_kept = q.get_nowait()
        assert oldest_kept["uptime"] == float(1000 + 15)
        orch.unsubscribe(q)

    asyncio.run(_run())


def test_history_endpoint_standby_buffer_fallback_and_db_priority():
    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            # 1. When DB is empty (Standby mode), /api/history?hours=0.083 falls back to timestamped live_buffer
            ts_now = datetime.now(timezone.utc).replace(tzinfo=None).isoformat() + "Z"
            orchestrator.live_buffer.append({
                "ts": ts_now,
                "uptime": 42.0,
                "state": 0,
                "sensors": {"weight": 3.14, "t_feed_pre": 30.0},
                "pump": {"speed": 0},
                "heaters": {},
                "sp": {}
            })

            resp_standby = await client.get("/api/history?hours=0.083")
            assert resp_standby.status_code == 200
            body_standby = resp_standby.json()
            assert len(body_standby) == 1
            assert body_standby[0]["ts"] == ts_now
            assert body_standby[0]["sensors"]["weight"] == 3.14

            # Longer historical horizons (>0.09h) still return empty when DB has no rows
            resp_6h = await client.get("/api/history?hours=6")
            assert resp_6h.status_code == 200
            assert resp_6h.json() == []

            # 2. When SQLite Logs1s has active run data, /api/history?hours=0.083 returns DB rows
            with SessionLocal() as db:
                db.add(Logs1s(
                    timestamp=datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(seconds=5),
                    uptime=105.0,
                    control_state=2,
                    temp_feed_res=24.0,
                    temp_feed_pre=140.0,
                    temp_liq_reac=190.0,
                    temp_gas_reac_int=210.0,
                    temp_gas_reac_ext=215.0,
                    h2_ppm=2.0,
                    weight=4.5,
                    pump_speed=120,
                    heater_feed_pre=50.0,
                    heater_liq_reac=60.0,
                    heater_gas_reac=70.0,
                    sp_feed_pre=140.0,
                    sp_liq_reac=190.0,
                    sp_gas_reac=210.0
                ))
                db.commit()

            resp_active = await client.get("/api/history?hours=0.083")
            assert resp_active.status_code == 200
            body_active = resp_active.json()
            assert len(body_active) == 1
            assert body_active[0]["uptime"] == 105.0
            assert body_active[0]["sensors"]["weight"] == 4.5

    asyncio.run(_run())


def test_static_assets_exclude_runtime_compilers_and_streaming_plugin():
    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            res_html = await client.get("/")
            assert res_html.status_code == 200
            html = res_html.text

            assert 'href="/styles.css"' in html
            assert 'src="/app.js"' in html
            assert 'src="/vendor/chart.umd.js"' in html
            assert "babel.min.js" not in html
            assert "tailwind.js" not in html
            assert "chartjs-plugin-streaming" not in html
            assert 'type="text/babel"' not in html

            res_js = await client.get("/app.js")
            assert res_js.status_code == 200
            assert "TelemetryChart" in res_js.text
            assert "parsing: false" in res_js.text
            assert "normalized: true" in res_js.text

            res_css = await client.get("/styles.css")
            assert res_css.status_code == 200
            assert ".bg-gray-900" in res_css.text

    asyncio.run(_run())
