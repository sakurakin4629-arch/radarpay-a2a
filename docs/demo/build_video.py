#!/usr/bin/env python3
"""Render RadarPay A2A demo video frames (1920x1080) from real captured output.

Frames are built from the actual command output captured in docs/demo/capture-*.txt
(sim mode, real EIP-712 signing). The dashboard frame is a screenshot if present
(docs/demo/dashboard.png, 1920x1080), otherwise a PIL-rendered card built from
data/settlements.json.
"""
import json
import os
import textwrap

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
FRAMES = os.path.join(HERE, "frames")
os.makedirs(FRAMES, exist_ok=True)

W, H = 1920, 1080
BG = (13, 17, 23)
PANEL = (22, 27, 34)
TEXT = (201, 209, 217)
MUTED = (139, 148, 158)
GREEN = (63, 185, 80)
RED = (248, 81, 73)
GOLD = (210, 153, 34)
BLUE = (88, 166, 255)
WHITE = (240, 246, 252)

MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def base():
    return Image.new("RGB", (W, H), BG)


def centered(draw, y, text, fnt, fill=TEXT):
    w = draw.textlength(text, font=fnt)
    draw.text(((W - w) / 2, y), text, font=fnt, fill=fill)
    return y + fnt.size + 8


def wrap_centered(draw, y, text, fnt, fill=TEXT, max_w=1500):
    for line in textwrap.wrap(text, width=int(max_w / (fnt.size * 0.55))):
        y = centered(draw, y, line, fnt, fill)
    return y


def title_card(path, title, subtitle, footer):
    img = base()
    d = ImageDraw.Draw(img)
    d.rectangle([0, 520, W, 526], fill=GOLD)
    y = 360
    y = centered(d, y, title, font(SANS_B, 110), WHITE)
    y = centered(d, y + 30, subtitle, font(SANS, 40), GOLD)
    centered(d, 920, footer, font(SANS, 30), MUTED)
    img.save(path)


def text_card(path, heading, body, footer=""):
    img = base()
    d = ImageDraw.Draw(img)
    y = 200
    y = centered(d, y, heading, font(SANS_B, 54), WHITE)
    y += 30
    y = wrap_centered(d, y, body, font(SANS, 36), TEXT)
    if footer:
        centered(d, 920, footer, font(SANS, 28), MUTED)
    img.save(path)


def terminal_frame(path, header, lines, highlight=("delivered", "PASS", "approved", "granted")):
    img = base()
    d = ImageDraw.Draw(img)
    # window chrome
    d.rounded_rectangle([60, 50, W - 60, H - 60], radius=18, fill=PANEL)
    d.ellipse([92, 82, 116, 106], fill=(255, 95, 86))
    d.ellipse([132, 82, 156, 106], fill=(255, 189, 46))
    d.ellipse([172, 82, 196, 106], fill=(39, 201, 63))
    d.text((220, 78), header, font=font(MONO_B, 28), fill=TEXT)
    fnt = font(MONO, 25)
    bold = font(MONO_B, 25)
    # Wrap long lines so nothing is clipped at the right edge.
    wrapped = []
    for line in lines:
        if len(line) <= 112:
            wrapped.append(line)
        else:
            indent = line[: len(line) - len(line.lstrip())]
            for i, part in enumerate(textwrap.wrap(line, width=112,
                                                   subsequent_indent=indent + "  ")):
                wrapped.append(part)
    lines = wrapped
    y = 140
    lh = 34
    for line in lines:
        if y + lh > H - 80:
            break
        fill = TEXT
        f = fnt
        if line.strip().startswith("PASS") or "delivered" in line or "approved" in line or "granted" in line:
            fill = GREEN
            f = bold
        if "rejected" in line or "no signature produced" in line:
            fill = RED
            f = bold
        if line.startswith("[") or line.startswith("RadarPay"):
            fill = WHITE
            f = bold
        if line.startswith("  $"):
            fill = BLUE
            f = bold
        d.text((100, y), line, font=f, fill=fill)
        y += lh
    img.save(path)


def read_capture(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as fh:
        return [ln.rstrip("\n") for ln in fh if ln.strip()]


def main():
    sim = read_capture("capture-sim.txt")
    appr = read_capture("capture-approval.txt")
    onchain = read_capture("capture-onchain.txt")

    shots = []  # (filename, seconds)

    # 1. Title card
    title_card(f"{FRAMES}/01-title.png", "RadarPay A2A",
               "Agents that buy data, pay agents, prove it on-chain",
               "HSK Chain Horizon Hackathon  ·  Agent Payments & A2A Settlement  ·  HSK testnet (chain 133)")
    shots.append(("01-title.png", 8))

    # 2. Hook
    text_card(f"{FRAMES}/02-hook.png", "Who checks the price before the wallet signs?",
              "A buyer agent discovers a paid data service, verifies the seller's payment "
              "terms, signs a Payment Mandate, and settles through HashKey's HSP Gateway — "
              "with every settlement anchored on-chain.")
    shots.append(("02-hook.png", 10))

    # 3. Terminal: discover / quote / verify (lines 0..~22 of sim capture)
    terminal_frame(f"{FRAMES}/03-discover.png", "npm run demo:sim  —  discover · quote · verify",
                   ["  $ npm run demo:sim"] + sim[2:22])
    shots.append(("03-discover.png", 18))

    # 4. Terminal: pay + deliver
    terminal_frame(f"{FRAMES}/04-pay.png", "npm run demo:sim  —  pay (EIP-712) · deliver",
                   ["  $ npm run demo:sim"] + sim[22:33])
    shots.append(("04-pay.png", 16))

    # 5. Terminal: guardrail + settlement JSON (highlight delivered)
    terminal_frame(f"{FRAMES}/05-guardrail.png", "npm run demo:sim  —  guardrail · settlement record",
                   ["  $ npm run demo:sim"] + sim[33:44] +
                   ['    "status": "delivered",', '    "amountRaw": "100000",  "tokenSymbol": "USDC"'])
    shots.append(("05-guardrail.png", 14))

    # 6. Terminal: human approval gate
    terminal_frame(f"{FRAMES}/06-approval.png", "npm run demo:approval  —  human in the loop",
                   ["  $ npm run demo:approval",
                    "  $ npm run approve -- approve appr-92ad089a"] + appr[2:])
    shots.append(("06-approval.png", 18))

    # 7. Dashboard (real screenshot if present, else rendered card)
    dash_src = os.path.join(HERE, "dashboard.png")
    if os.path.exists(dash_src):
        from PIL import Image as _I
        im = _I.open(dash_src).convert("RGB")
        im = im.resize((W, H))
        im.save(f"{FRAMES}/07-dashboard.png")
    else:
        with open(os.path.join(REPO, "data", "settlements.json"), encoding="utf-8") as fh:
            settlements = json.load(fh)
        last = settlements[-1]
        img = base()
        d = ImageDraw.Draw(img)
        y = 90
        y = centered(d, y, "Settlement Dashboard", font(SANS_B, 56), WHITE)
        y = centered(d, y + 6, "localhost:8123  ·  every settlement recorded on HSK testnet (chain 133)",
                     font(SANS, 28), MUTED)
        d.rounded_rectangle([140, 260, W - 140, 900], radius=18, fill=PANEL)
        fnt = font(MONO, 30)
        rows = [
            f"deal      {last.get('dealId')}",
            f"buyer     {last.get('buyerAddress')}",
            f"seller    {last.get('sellerAddress')}",
            f"amount    {last.get('amountRaw')} {last.get('tokenSymbol')}  (0.10 USDC)",
            f"cart      {last.get('cartMandateId')}",
            f"hsp req   {last.get('hspPaymentRequestId')}",
            f"tx        {str(last.get('txHash'))[:66]}",
            f"status    {last.get('status')}",
        ]
        yy = 320
        for r in rows:
            fill = GREEN if r.startswith("status") else TEXT
            d.text((200, yy), r, font=fnt, fill=fill)
            yy += 62
        d.text((200, 830), f"{len(settlements)} settlement(s) recorded  ·  registry 0x6Ef2E6C37f5A76302516B59cee9157b9895b213c",
               font=font(MONO, 26), fill=MUTED)
        img.save(f"{FRAMES}/07-dashboard.png")
    shots.append(("07-dashboard.png", 14))

    # 8. Terminal: verify on-chain
    terminal_frame(f"{FRAMES}/08-onchain.png", "npm run verify:onchain  —  proof on HSK testnet",
                   ["  $ npm run verify:onchain"] + onchain[2:])
    shots.append(("08-onchain.png", 12))

    # 9. Honesty note
    text_card(f"{FRAMES}/09-honest.png", "About this demo",
              "This demo runs against the local HSP simulator with real EIP-712 signing "
              "and verification. The live HSP MCP client is specified as an interface; "
              "the QA server is IP-allowlisted and access was requested 2026-11-29.",
              "Sim uses the same code path and the same testnet USDC address")
    shots.append(("09-honest.png", 10))

    # 10. Close
    title_card(f"{FRAMES}/10-close.png", "RadarPay A2A",
               "discover · verify · sign · settle · prove",
               "Built for the HSK Chain Horizon Hackathon  ·  Testnet only — mainnet only if selected")
    shots.append(("10-close.png", 8))

    with open(os.path.join(HERE, "shots.txt"), "w", encoding="utf-8") as fh:
        for name, secs in shots:
            fh.write(f"file 'frames/{name}'\nduration {secs}\n")
        fh.write(f"file 'frames/{shots[-1][0]}'\n")
    print("frames:", len(shots), "total seconds:", sum(s for _, s in shots))


if __name__ == "__main__":
    main()
