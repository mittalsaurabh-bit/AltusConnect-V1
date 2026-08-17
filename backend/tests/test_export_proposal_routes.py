"""Guard the /export-proposal/carpets path so it cannot fall through to home."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APP_JS = ROOT / "frontend" / "src" / "App.js"
DEPLOY_INDEX = ROOT / "deploy" / "export-proposal" / "carpets" / "index.html"
NGINX_SNIPPET = ROOT / "deploy" / "nginx" / "altus-export-proposal.conf"
INSTALL_SCRIPT = ROOT / "scripts" / "install-export-proposal-on-vps.sh"


def test_app_js_registers_carpets_proposal_before_catchall():
    text = APP_JS.read_text(encoding="utf-8")
    assert "ExportStrategyDashboard" in text
    carpets = text.index("/export-proposal/carpets")
    catchall = text.rindex('path="*"')
    assert carpets < catchall, "export-proposal route must be declared before the * catch-all"


def test_unknown_route_does_not_send_export_proposal_home():
    text = APP_JS.read_text(encoding="utf-8")
    assert "function UnknownRoute" in text
    assert "isExportProposalPath" in text
    # The catch-all must render UnknownRoute, not a hard Navigate to "/".
    catchall_block = text[text.rindex('path="*"') : text.rindex('path="*"') + 80]
    assert "UnknownRoute" in catchall_block
    assert 'Navigate to="/"' not in catchall_block


def test_standalone_bundle_is_rooted_at_export_proposal_carpets():
    html = DEPLOY_INDEX.read_text(encoding="utf-8")
    assert "/export-proposal/carpets/static/js/" in html
    assert "/export-proposal/carpets/static/css/" in html
    assert (ROOT / "deploy" / "export-proposal" / "carpets" / "static" / "js" / "main.94cfdfef.js").is_file()


def test_nginx_snippet_pins_export_proposal_prefix():
    text = NGINX_SNIPPET.read_text(encoding="utf-8")
    assert "location ^~ /export-proposal/" in text
    assert "/export-proposal/carpets/index.html" in text
    assert "location = /export-proposal" in text


def test_install_script_uses_this_branch_and_copies_deploy_tree():
    text = INSTALL_SCRIPT.read_text(encoding="utf-8")
    assert "cursor/fix-export-proposal-redirect-827d" in text
    assert "deploy/export-proposal" in text
    assert "altus-export-proposal.conf" in text
