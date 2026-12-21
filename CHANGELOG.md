# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Common Changelog](https://common-changelog.org/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> [!NOTE]
>
> Starting with v7.2.0, removing a chain is not considered a breaking change, since networks can shut down outside our
> control.

[7.4.0]: https://github.com/sablier-labs/indexers/compare/v7.3.1...v7.4.0
[7.3.1]: https://github.com/sablier-labs/indexers/compare/v7.3.0...v7.3.1
[7.3.0]: https://github.com/sablier-labs/indexers/compare/v7.2.0...v7.3.0
[7.2.0]: https://github.com/sablier-labs/indexers/compare/v7.1.0...v7.2.0
[7.1.0]: https://github.com/sablier-labs/indexers/compare/v7.0.0...v7.1.0
[7.0.0]: https://github.com/sablier-labs/indexers/compare/v6.0.0...v7.0.0
[6.0.0]: https://github.com/sablier-labs/indexers/releases/tag/v6.0.0
[5.1.0]: https://github.com/sablier-labs/indexers/compare/v5.0.0...v5.1.0
[5.0.0]: https://github.com/sablier-labs/indexers/compare/v4.0.1...v5.0.0
[4.0.1]: https://github.com/sablier-labs/indexers/compare/v4.0.0...v4.0.1
[4.0.0]: https://github.com/sablier-labs/indexers/compare/v3.0.0...v4.0.0
[3.0.0]: https://github.com/sablier-labs/indexers/compare/v2.0.0...v3.0.0
[2.0.0]: https://github.com/sablier-labs/indexers/compare/v1.2.0...v2.0.0
[1.2.0]: https://github.com/sablier-labs/indexers/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/sablier-labs/indexers/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/sablier-labs/indexers/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/sablier-labs/indexers/releases/tag/v1.0.0
[4716449]: https://github.com/sablier-labs/indexers/commit/4716449e

## [7.4.0] - 2026-12-21

### Removed

- Remove Blast (chain ID `81457`) from `envioChains` and the Envio `airdrops` and `streams` registries.
  `getIndexerEnvio` and `getIndexer` with `vendor: "envio"` now return `undefined` for Blast. The shared endpoints
  retain its history through block 42,249,449 ([523d2c9](https://github.com/sablier-labs/indexers/commit/523d2c94)).

## [7.3.1] - 2026-12-07

### Fixed

- Pin the runtime `sablier` dependency to `4.2.3` and remove its peer requirement so apps can use SDK `4.3.0` while
  indexers retain Sei and Unichain support.

## [7.3.0] - 2026-11-17

### Changed

- Bump `sablier` dependency from `^4.2.0` to `^4.2.3`

### Removed

- Remove XDC (chain ID `50`) support from the Envio `airdrops` and `streams` indexers. `getIndexerEnvio` and
  `getIndexer` with `vendor: "envio"` now return `undefined` for XDC, and the chain is no longer part of `envioChains`

## [7.2.0] - 2026-10-19

### Removed

- Remove Sophon (chain ID `50104`) support from the Envio `airdrops` and `streams` indexers. `getIndexerEnvio` and
  `getIndexer` with `vendor: "envio"` now return `undefined` for Sophon, and the chain is no longer part of
  `envioChains`
- Remove Superseed (chain ID `5330`) support from the Envio `airdrops` and `streams` indexers, following the network's
  sunset and its removal from `sablier`. `getIndexerEnvio` and `getIndexer` with `vendor: "envio"` now return
  `undefined` for Superseed, and the chain is no longer part of `envioChains`

### Changed

- Bump `sablier` dependency from `^4.1.0` to `^4.2.0`

## [7.1.0] - 2026-08-12

### Added

- Re-add Denergy (chain ID `369369`) `airdrops` and `streams` Graph indexers, following the chain's return to `sablier`.
  `getIndexerGraph` and `getIndexer` with `vendor: "graph"` resolve Denergy again, and it is part of `graphChains` and
  the Graph deploy targets once more. Denergy is served by a custom Graph node, so it is excluded from the
  decentralized-network deploy flow and is not available on Envio

### Changed

- Bump `sablier` dependency from `^4.0.0` to `^4.1.0`

## [7.0.0] - 2026-08-03

### Removed

- **Breaking:** Remove the Abstract (chain ID `2741`) `airdrops` and `streams` Graph indexers, following the end of
  Abstract support by The Graph. `getIndexerGraph` and `getIndexer` with `vendor: "graph"` now return `undefined` for
  Abstract, and the chain is no longer part of `graphChains` or the Graph deploy targets. Abstract remains fully
  supported on Envio, so `getIndexerEnvio` is unaffected — consumers should read Abstract data through Envio

## [6.0.0] - 2026-07-30

### Changed

- **Breaking:** Require `sablier` v4 as dependency and peer dependency ([`4716449`][4716449])

### Removed

- **Breaking:** Remove Denergy support following its removal from `sablier` ([`4716449`][4716449])

## [5.1.0] - 2026-07-15

### Changed

- Deprecate `BILLING_ADDRESS` export now that the in-app billing system has been removed
  ([#343](https://github.com/sablier-labs/indexers/pull/343))
- Bump `sablier` dependency from `^3.9.0` to `^3.12.0`

### Added

- Add Robinhood Chain (chain ID `4663`) support to the Envio `airdrops` and `streams` indexers

### Fixed

- Pin the HyperEVM HyperSync URL to `hyperliquid`
- Pin the Robinhood Chain HyperSync URL to `robinhood`

## [5.0.0] - 2026-04-16

### Changed

- Bump `sablier` dependency from `^3.3.5` to `^3.9.0`

### Added

- Add `getIndexerKeyForProtocol` helper mapping `airdrops | flow | lockup` to the public `airdrops | streams` indexer
  key
- Add `getProtocolForIndexerKey` helper returning the canonical protocol for a given indexer key

### Removed

- **Breaking:** Remove `getProtocolGraphIndexer`; use `getIndexerGraph` with an `Indexer.IndexerKey` instead

## [4.0.1] - 2026-04-08

### Changed

- De-duplicate `Sponsor` and `Sponsorship` entity definitions across airdrops and streams schemas
  ([#330](https://github.com/sablier-labs/indexers/pull/330))

### Fixed

- Fix converter URL by removing erroneous `/v1/graphql` path segment
  ([`7fbd5a7`](https://github.com/sablier-labs/indexers/commit/7fbd5a7a))

## [4.0.0] - 2026-04-06

### Changed

- **Breaking:** Merge Flow and Lockup indexers into a unified `streams` surface
  ([#312](https://github.com/sablier-labs/indexers/pull/312))
- **Breaking:** Replace `Indexer.Protocol` with `Indexer.IndexerKey` (`airdrops | streams`) on public-facing types
  (`Indexer.protocol` → `Indexer.indexer`)
- **Breaking:** Remove exported `flow` and `lockup` registry entries from `envio` and `graph` maps; use `streams`
  instead
- **Breaking:** Rename generated schema artifact from `lockup.graphql` to `streams.graphql` and delete `flow.graphql`
- Bump `sablier` dependency from `^3.3.2` to `^3.3.5`

### Added

- Add `Indexer.Target` and `Indexer.GraphTarget` type aliases for codegen build targets
- Add `converterURL` field to `Indexer.EnvioDeployment` for subgraph-compatible GraphQL API
  ([#318](https://github.com/sablier-labs/indexers/pull/318))
- Add `getEnvioDeployment` helper function
- Add `getProtocolGraphIndexer` helper for protocol-level Graph lookups

## [3.0.0] - 2026-03-23

### Changed

- **Breaking:** Bump `sablier` dependency to `^3.3.2` (peer dependency now `^3`)

### Added

- Add `Model` namespace with shared types for cross-indexer use (`Contract`, `ContractSource`, `Event`, `EventMap`,
  `ProtocolMap`, `Version`)
- Add `Sponsor` and `Sponsorship` entities to lockup GraphQL schema (Envio only)
  ([#301](https://github.com/sablier-labs/indexers/pull/301))
- Add Variable Claim Amount (VCA) campaign support to airdrops schema
  ([#276](https://github.com/sablier-labs/indexers/pull/276))
- Add `granularity` field to `Stream` entity in lockup schema
  ([#308](https://github.com/sablier-labs/indexers/pull/308))
- Add `BILLING_ADDRESS` constant

### Removed

- **Breaking:** Remove `getExperimentalURL()` function and `experimental` module
- **Breaking:** Remove Blast, Core DAO, and Sei from The Graph subgraphs

## [2.0.0] - 2026-02-06

### Changed

- **BREAKING**: Bump `sablier` dependency to `^2.0.1` (peer dependency now `^2.x`)
- Make package ESM by default

### Added

- Add dual CJS/ESM build with `exports` map supporting `"."` and `./*` wildcard subpaths
- Add new EVM chains: Core DAO, Monad, Denergy, and Sei ([#249](https://github.com/sablier-labs/indexers/pull/249),
  [#267](https://github.com/sablier-labs/indexers/pull/267), [#300](https://github.com/sablier-labs/indexers/pull/300))
- Add `depleted` boolean field to Lockup streams ([#270](https://github.com/sablier-labs/indexers/pull/270))
- Add `ShapeSource` enum and `shapeSource` field for shape inference tracking
  ([#272](https://github.com/sablier-labs/indexers/pull/272))
- Add `getIndexerGraph` and `getIndexerEnvio` convenience functions

### Removed

- **BREAKING:** Remove GraphQL codegen infrastructure (`src/gql/`, `src/fragments/`, `src/queries/`)
- **BREAKING:** Remove `OrderDirection` and `Order_By` enums from exported types
- **BREAKING:** Deprecate Arbitrum Sepolia and Optimism Sepolia testnets
  ([#289](https://github.com/sablier-labs/indexers/pull/289))

## [1.2.0] - 2025-10-22

### Changed

- Bump `sablier` package to v1.4.0
- Update documentation in GraphQL files
- Update `gql` bindings

### Added

- Add `Contract` entity in GraphQL schemas
- Add `Indexer.Name` type
- Add `DeprecatedStream` entity in GraphQL schemas, and deprecate fee-less contracts
  ([#189](https://github.com/sablier-labs/indexers/pull/189))
- Support the latest Sablier releases (Airdrops v2.0, and Flow v2.0, and Lockup v3.0)

### Fixed

- Fix subgraph names and testing URLs ([#205](https://github.com/sablier-labs/indexers/pull/205))

### Removed

- Remove `User`, `UserTransaction`, `Revenue`, and `RevenueTransaction` entities from GraphQL schemas
- Remove Envio support for Form Network, Lightlink, Sei, and Tangle
- Remove The Graph support for Form Network, IoTex, and Mode

## [1.1.1] - 2025-09-01

### Changed

- Bump viem to v2.35
- Bump sablier devkit dependency

### Fixed

- Fix subgraph names ([#205](https://github.com/sablier-labs/indexers/pull/205))

## [1.1.0] - 2025-08-25

### Changed

- Bump sablier devkit dependency to v1.1.0

### Added

- Add new EVM chains: Sonic and HyperEVM ([#193](https://github.com/sablier-labs/indexers/pull/193))

### Fixed

- Fix deployment ID for zkSync subgraph

## [1.0.0] - 2025-08-18

### Added

- Initial release
