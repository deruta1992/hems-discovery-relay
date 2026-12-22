# HEMS Discovery Relay

Home Assistant OS 上で ECHONET Lite の機器探索を別のサブネットへ中継する実験版アプリです。既存の HEMS ECHONET Lite 統合と併用します。

[Home Assistant にリポジトリを追加](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fderuta1992%2Fhems-discovery-relay)

## インストール

1. 上のリンクでリポジトリを追加します。手動の場合は「設定 → アプリ（旧アドオン）→ ストア → 右上の ⋮ → リポジトリ」に次の URL を登録してください。

   https://github.com/deruta1992/hems-discovery-relay

2. ストアを更新して HEMS Discovery Relay をインストールします。初回はコンテナをビルドするため時間がかかります。
3. [設定と検証手順](hems_relay/DOCS.md)に従い、観測モードで動作を確認します。

Home Assistant Supervisor が必要です。HACS への登録は不要です。Docker の模擬通信で検証済みです。実機での探索成功には返信経路と既存統合の動作確認が必要です。

## 本番コードとテスト

- [hems_relay/relay.mjs](hems_relay/relay.mjs) が本番の実行コードです。Dockerfile はこのファイルだけをイメージにコピーします。
- [hems_relay/tests/](hems_relay/tests/) にテストと実行スクリプトをまとめています。Docker ビルド時は対象外です。

PowerShell 7 と Linux コンテナを実行できる Docker を使い、リポジトリ直下で次を実行します。

~~~powershell
./hems_relay/tests/test.ps1
~~~

テスト時のみ tests を読み取り専用でマウントします。単体テストと模擬通信テストはいずれも外部ネットワークから隔離し、模擬通信のコンテナだけに NET_ADMIN を付与します。
