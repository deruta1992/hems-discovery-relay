# HEMS Discovery Relay

Home Assistant OS 上で ECHONET Lite の機器探索を別のサブネットへ中継する実験版アプリです。既存の HEMS ECHONET Lite 統合と併用します。

[Home Assistant にリポジトリを追加](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fderuta1992%2Fhems-discovery-relay)

## インストール

1. 上のリンクでリポジトリを追加します。手動の場合は「設定 → アプリ（旧アドオン）→ ストア → 右上の ⋮ → リポジトリ」に次の URL を登録してください。

   https://github.com/deruta1992/hems-discovery-relay

2. ストアを更新して HEMS Discovery Relay をインストールします。初回はコンテナをビルドするため時間がかかります。
3. [設定と検証手順](hems_relay/DOCS.md)に従い、観測モードで動作を確認します。

Home Assistant Supervisor が必要です。HACS への登録は不要です。Docker の模擬通信で検証済みです。実機での探索成功には返信経路と既存統合の動作確認が必要です。
