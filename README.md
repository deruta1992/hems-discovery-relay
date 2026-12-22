# HEMS Discovery Relay

[![Relay tests](https://github.com/deruta1992/hems-discovery-relay/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/deruta1992/hems-discovery-relay/actions/workflows/test.yml)

Home Assistant OS から別のサブネットにある ECHONET Lite 機器へ、探索要求を中継するアプリです。開発者の自宅で実機動作を確認しています。

> **導入前に**  
> 開発者宅と同じ構成で使うには、先に [HACS](https://www.hacs.xyz/) をセットアップし、HACS から [HEMS Echonet Lite](https://github.com/sayurin/hems_echonet_lite) 統合をインストールして設定してください。機器の検出とセンサーの更新はこの統合が担当します。Relay 本体は Home Assistant のアプリストアから追加します。

## 背景と解決する課題

家電を専用の VLAN に分けていると、Home Assistant から機器の IP アドレスに直接通信できても、自動探索で機器が見つからないことがあります。探索に使うマルチキャストがルーターを越えて届かないためです。

Relay は Home Assistant が送った探索要求を受け取り、登録した機器の IP アドレスにユニキャストで送り直します。ネットワークを分けたまま、探索先を機器ごとに指定できます。

## ネットワーク構成例

以下は架空のアドレスです。矢印は探索要求と応答の流れを示します。

```mermaid
flowchart LR
    subgraph HA["Home Assistant OS · 192.168.10.20/24"]
        I["HEMS Echonet Lite 統合"] -->|マルチキャスト探索| R["Discovery Relay"]
    end
    R -->|ユニキャスト| F["ルーター"]
    subgraph IoT["IoT 用 VLAN · 192.168.20.0/24"]
        D["ECHONET Lite 機器 · 192.168.20.30"]
    end
    F -->|探索要求| D
    D -.->|応答| F
    F -.->|応答| I
```

**機器からの応答は Relay を経由しません。** 対象機器との間で UDP 3610 の要求と応答が通るように、ルーティング、ファイアウォール、NAT を確認してください。インターネット側へのポート開放は不要です。

Relay が転送するのは、指定した Home Assistant から `224.0.23.0:3610` に送信された 14 バイトの Get D6 探索要求だけです。通知の中継、機器の制御、独自の定期探索は行いません。

## Relay のインストール

Home Assistant Supervisor が必要です。対応アーキテクチャは `amd64` と `aarch64` です。

[Home Assistant にリポジトリを追加](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fderuta1992%2Fhems-discovery-relay)

1. 上のリンクでリポジトリを追加します。手動の場合は「設定 → アプリ（旧アドオン）→ ストア → 右上の ⋮ → リポジトリ」に次の URL を登録してください。

   https://github.com/deruta1992/hems-discovery-relay

2. ストアを更新して HEMS Discovery Relay をインストールします。初回はコンテナをビルドするため時間がかかります。

## 設定と動作確認

アプリの設定画面で、次の例を自宅のアドレスに置き換えて保存します。

```yaml
local_ip: 192.168.10.20
targets:
  - 192.168.20.30
observe_only: true
```

- `local_ip` は Home Assistant 自身の IPv4 アドレスです。仮想マシンの場合はゲストのアドレスを指定します。
- `targets` には IP アドレスが分かっている機器を 1〜8 台指定します。対応するプライベート IPv4 の範囲は[設定ガイド](hems_relay/DOCS.md)を参照してください。
- `observe_only: true` では要求をログに記録し、機器には転送しません。

1. **探索を観測する。** 統合が動作している状態で Relay を起動します。`Ready` が出たら統合で再探索し、ログに `D6 TID` と `observe` が出ることを確認します。
2. **転送を有効にする。** `observe_only` を `false` に変更して Relay を再起動し、再探索します。`relay` は送信を試みたことを示します。
3. **機器の応答を確認する。** Home Assistant で機器が表示され、センサーの値が更新されることを確認してから自動起動を有効にします。

`relay` が出ても機器が見つからない場合は、返信経路と、統合が別サブネットからの応答を受け付けるかを確認してください。ポート競合や復旧については[制約と復旧](hems_relay/DOCS.md#制約と復旧)を参照してください。

## コントリビューション

実機での動作報告、バグ報告、ドキュメントの改善、コードの修正を歓迎します。

- [Issues](https://github.com/deruta1992/hems-discovery-relay/issues) での動作報告には、機器のメーカー・型番、Home Assistant・統合・Relay のバージョン、ネットワーク構成、探索とセンサー更新の結果を添えてください。ログの IP アドレスや機器識別子は伏せてください。
- 不具合の報告には再現手順と期待した動作も記載してください。大きな仕様変更は実装前に Issue でご相談ください。
- Pull Request は目的ごとに分け、変更理由と確認結果を記載してください。通信処理を変更した場合はテストを、設定を変更した場合は関連ドキュメントも更新してください。

## 本番コードとテスト

GitHub Actions では、Pull Request の作成・更新時と main への push 時に、以下と同じスクリプトでビルド・単体テスト・模擬通信テストを実行します。[Relay tests](https://github.com/deruta1992/hems-discovery-relay/actions/workflows/test.yml) から手動実行もできます。

- [hems_relay/relay.mjs](hems_relay/relay.mjs) が本番の実行コードです。Dockerfile はこのファイルだけをイメージにコピーします。
- [hems_relay/tests/](hems_relay/tests/) にテストと実行スクリプトをまとめています。Docker ビルド時は対象外です。

PowerShell 7 と Linux コンテナを実行できる Docker を使い、リポジトリ直下で次を実行します。

~~~powershell
./hems_relay/tests/test.ps1
~~~

テスト時のみ tests を読み取り専用でマウントします。単体テストと模擬通信テストはいずれも外部ネットワークから隔離し、模擬通信のコンテナだけに NET_ADMIN を付与します。

