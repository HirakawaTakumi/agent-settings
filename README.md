# agent-settings

Claude Code、Codex、DeepSeek Harnessの個人設定。Claude CodeとCodexはシンボリックリンクで参照し、DeepSeek Harnessには軽量版をコピーする。

## 想定環境

- DeepSeek HarnessはWindowsのPowerShell
- Claude CodeとCodexはmacOSまたはWSL2上。WSL2ではLinux側のファイルシステムにcloneする。

## 構成

```
.
├── AGENTS.md                  # Claude CodeとCodexの共通ルール
├── .dsh/AGENTS.md             # DeepSeek Harness用の軽量版
├── CLAUDE.md -> AGENTS.md     # 中身が分岐したら実ファイル化
├── .agents/
│   └── skills/                # エージェント共通のスキル(実体)
│       ├── muse/SKILL.md         # ローカルMuseへの委任（Windows）
│       └── pr-review/SKILL.md
├── .claude/
│   ├── settings.json          # モデル / effortLevel / テーマ・TUI / ステータスライン / プラグイン
│   ├── statusline-command.sh  # ステータスラインのエントリポイント
│   ├── statusline-parse.py    # 画面下部の表示を組み立てる本体
│   └── skills -> ../.agents/skills
└── .codex/
    └── skills -> ../.agents/skills
```

スキルは `.agents/skills/` にだけ配置。`.claude/` と `.codex/` にはそのエージェント固有の設定のみ。

## Museスキル（Windows）

[共通スキルのmuse](.agents/skills/muse/SKILL.md)を使うと、`$muse このコードをレビューして` のようにローカルMuseに依頼できる。Windows版Codexでは`.agents/skills/muse`をフォルダごと`~/.codex/skills/muse`に配置する。既定は読み取り専用。DSHのデスクトップ会話には追記されない。

Node.js、Windows版DSH、起動済みのMuseサーバー（`127.0.0.1:18099`、モデル`stock`）が必要。別のPCでは`scripts/muse.cjs`のDSHと`api_tokens.yml`の参照先を確認する。認証情報はリポジトリに含めない。

## DeepSeek Harnessのセットアップ

WindowsのPowerShellでリポジトリ直下から実行する。既存の設定がある場合は上書きせず、差分を確認して必要な変更を取り込む。

```powershell
$dest = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $HOME ".dsh" }
New-Item -ItemType Directory -Path $dest -Force | Out-Null
[System.IO.File]::Copy((Resolve-Path ".dsh/AGENTS.md").Path, (Join-Path $dest "AGENTS.md"), $false)
```

新規セッションで読み込まれる。DSHで選択する全モデルに適用される。コピー後の変更は自動同期されないため、`git pull`後は`.dsh/AGENTS.md`と配置先を比較する。`install.sh`はDSHの設定を変更しない。

## Claude CodeとCodexのセットアップ

設定を持ち込みたい別の PC で実行。設定の出どころの PC では実行不要（既存の `~/.claude` をそのまま使用）。

```sh
./install.sh
```

- 何度実行しても安全。すでにリンクなら張り直しのみ
- リンクでない実ファイルは `~/.agent-settings-backup/<日時>/` に退避してから張り替え
- 置き場所は `CLAUDE_CONFIG_DIR` / `CODEX_HOME` で変更可（既定 `~/.claude`、`~/.codex`）

## Claude CodeとCodexの更新

- ルールは `AGENTS.md`、スキルは `.agents/skills/<名前>/SKILL.md` を編集・追加して commit
- `install.sh` 済みの PC は保存時点で反映。他の PC は `git pull` のみ
- リンクしていない PC（設定の出どころ）は `~/.claude` 側の変更を手でコピー

## ref
1. [Claude Code と Codex でスキルと設定を共有する](https://zenn.dev/optimisuke/articles/7c68a24a032b4d#%E3%81%AF%E3%81%98%E3%82%81%E3%81%AB)
