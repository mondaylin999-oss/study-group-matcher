#!/usr/bin/env python3
"""Build presentation-brief.pdf from presentation-brief.md using reportlab."""

from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "presentation-brief.md"
OUTPUT = ROOT / "presentation-brief.pdf"


def escape(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def inline(text: str) -> str:
    escaped = escape(text)
    parts = escaped.split("**")
    rebuilt = []
    for index, part in enumerate(parts):
        rebuilt.append(f"<b>{part}</b>" if index % 2 else part)
    return "".join(rebuilt).replace("`", "")


def build() -> None:
    styles = getSampleStyleSheet()
    title = ParagraphStyle("BriefTitle", parent=styles["Title"], fontSize=20, leading=24, spaceAfter=8)
    heading = ParagraphStyle("BriefHeading", parent=styles["Heading2"], fontSize=13, leading=16, spaceBefore=10, spaceAfter=6)
    body = ParagraphStyle("BriefBody", parent=styles["BodyText"], fontSize=10.5, leading=14, spaceAfter=6)
    bullet = ParagraphStyle("BriefBullet", parent=body, leftIndent=8)

    story = []
    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    bullets = []

    def flush_bullets() -> None:
        nonlocal bullets
        if not bullets:
            return
        story.append(
            ListFlowable(
                [ListItem(Paragraph(inline(item), bullet), leftIndent=12) for item in bullets],
                bulletType="bullet",
                start="•",
            )
        )
        story.append(Spacer(1, 4))
        bullets = []

    for raw in lines:
        line = raw.rstrip()
        if not line:
            flush_bullets()
            continue
        if line.startswith("# "):
            flush_bullets()
            story.append(Paragraph(inline(line[2:]), title))
        elif line.startswith("## "):
            flush_bullets()
            story.append(Paragraph(inline(line[3:]), heading))
        elif line.startswith("- "):
            bullets.append(line[2:])
        elif line.startswith("```"):
            flush_bullets()
        else:
            flush_bullets()
            story.append(Paragraph(inline(line), body))

    flush_bullets()

    doc = SimpleDocTemplate(
        str(OUTPUT),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="Study Group Matcher — Ideathon presentation brief",
        author="Local prototype package",
    )
    doc.build(story)
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    build()
