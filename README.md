# HERSTORY

**A Living Museum of Women's Stories, Art & Ideas.**
*Not just the stories we were told, but the stories we have yet to discover.*

HERSTORY 是一座探索女性歷史、文化、藝術、思想與生活經驗的雙語（繁體中文／English）數位博物館。這個 repository 是網站目前版本的備份：靜態 HTML / CSS / Vanilla JavaScript，沒有框架、沒有建置步驟、不需安裝套件。

## 頁面

| 頁面 | 繁體中文 | English |
| --- | --- | --- |
| 首頁 | [index.html](index.html) | [en/index.html](en/index.html) |
| 關於 | [about/](about/index.html) | [en/about/](en/about/index.html) |
| HER WORDS 展區 | [her-words/](her-words/index.html) | [en/her-words/](en/her-words/index.html) |
| HER ART 展區 | [her-art/](her-art/index.html) | [en/her-art/](en/her-art/index.html) |
| HER LIFE 展區 | [her-life/](her-life/index.html) | [en/her-life/](en/her-life/index.html) |
| HER WORLD 展區 | [her-world/](her-world/index.html) | [en/her-world/](en/her-world/index.html) |
| NÜSHU 女書（籌備中） | [exhibitions/nushu/](exhibitions/nushu/index.html) | [en/exhibitions/nushu/](en/exhibitions/nushu/index.html) |
| A Room of One's Own（籌備中） | [exhibitions/a-room-of-ones-own/](exhibitions/a-room-of-ones-own/index.html) | [en/…](en/exhibitions/a-room-of-ones-own/index.html) |
| The Unseen Hours（籌備中） | [exhibitions/the-unseen-hours/](exhibitions/the-unseen-hours/index.html) | [en/…](en/exhibitions/the-unseen-hours/index.html) |

所有連結都是相對路徑，可以放在任何子路徑下（例如 GitHub Pages 的 `/<repo>/`）。

## 本機開啟

任何靜態伺服器都可以，例如在 repository 根目錄：

```powershell
python -m http.server 8000
```

然後開啟 `http://localhost:8000/index.html`。直接用檔案路徑（`file://`）開啟大部分內容也能閱讀，但建議用伺服器。

## 待辦

- **字體**：首頁與 HER WORDS 指定的 Bahnschrift、Noto Serif TC、Noto Sans TC、Sitka Text 沒有隨網站提供字檔（`assets/css/r9/fonts.css`）。在沒有這些字體的電腦上會改用系統字體，版面與頁尾大型字標需要目視確認；之後需選定可散布的字體（例如 OFL 授權）並自行託管子集。
- 三檔展覽仍是籌備中的草稿；NÜSHU 由 HER WORDS 展區頁進入。
- HER ART／HER LIFE／HER WORLD 展區頁與 About 仍是前一版的視覺設計。

## 素材與授權

- 女書影像：Tao Kai，[NüshuScript.jpg](https://commons.wikimedia.org/wiki/File:N%C3%BCshuScript.jpg)，Wikimedia Commons，PD-self。原件書寫者、年代與釋文未詳。
- 字體：Cormorant Garamond、Source Han Serif 衍生子集（Herstory Reading）、Noto Serif TC／Noto Sans TC／Sans Serif Collection 衍生子集，皆依 SIL Open Font License 1.1，授權全文隨附於 `assets/fonts/`。
- 其餘圖像與互動作品為 HERSTORY 原創、以程式繪製；各頁「來源與製作」段落有逐件說明。
