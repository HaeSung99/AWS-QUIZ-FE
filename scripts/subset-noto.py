#!/usr/bin/env python3
"""Noto Sans KR Regular를 KS X 1001 한글 2350자와 영문·기호만 남긴 woff2로 줄입니다.

런타임 의존성이 아닙니다. 글꼴을 다시 만들 때만 fonttools, brotli가 필요합니다.

  python3 scripts/subset-noto.py NotoSansKR-Regular.ttf app/fonts/NotoSansKR-400.woff2
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path


def hangul_2350() -> str:
    chars: list[str] = []
    for lead in range(0xB0, 0xC9):
        for trail in range(0xA1, 0xFF):
            try:
                text = bytes([lead, trail]).decode("euc-kr")
            except UnicodeDecodeError:
                continue
            if "\uac00" <= text <= "\ud7a3":
                chars.append(text)
    if len(chars) != 2350:
        raise SystemExit(f"KS X 1001 한글이 2350자가 아닙니다: {len(chars)}")
    return "".join(chars)


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("사용법: python3 scripts/subset-noto.py <원본.ttf> <출력.woff2>")
    source = Path(sys.argv[1])
    target = Path(sys.argv[2])
    if not source.is_file():
        raise SystemExit(f"원본 글꼴이 없습니다: {source}")
    unicodes = "".join(chr(code) for code in range(0x20, 0x7F))
    unicodes += "·×✓✗—–…→←↑↓※"
    unicodes += hangul_2350()
    target.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            sys.executable,
            "-m",
            "fontTools.subset",
            str(source),
            f"--output-file={target}",
            "--flavor=woff2",
            f"--text={unicodes}",
            "--layout-features=*",
            "--no-hinting",
            "--desubroutinize",
        ],
        check=True,
    )
    print(f"{target} {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()
