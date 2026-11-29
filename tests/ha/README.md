# At Home Cards smoke test in Home Assistant

Runs every At Home card inside a real Home Assistant with the `demo` integration: each card renders without errors, its sheet opens and closes, and one tap reaches HA. CI runs it on the current HA release and the beta (`.github/workflows/atc-ha-smoke.yml`).

```bash
npm run build:cards
HA_VERSION=stable docker compose -f tests/ha/compose.yaml up -d   # or beta
npm run test:ha
docker compose -f tests/ha/compose.yaml down
```

The setup onboards the fresh instance with throwaway credentials (`HA_TEST_USER` / `HA_TEST_PASSWORD`), registers `/local/at-home-cards/at-home-cards.js` and saves the `at-home-test` dashboard. It runs again safely on the same instance. Set `HA_URL` for an instance elsewhere. Never point it at a real Home Assistant: it creates a user, a dashboard and a resource.

Without Docker, a Python 3.13 venv works too: `pip install homeassistant`, copy `configuration.yaml` into an empty config folder, copy `build/at-home-cards` to `<config>/www/at-home-cards`, then `hass -c <config>`.
