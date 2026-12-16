# Windows client 1.26.71.1 static findings

SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Addresses below are PE VAs unless identified as file offsets.

## Particle lifetime and collision

The `particle_lifetime_events` and `particle_motion_collision` names are referenced at `0x143893654` and `0x143893876` within the same .pdata range `0x1438923B0`–`0x143893920`, using helper `0x143868030`. Separate field lookups reference `expiration_event` at `0x143EBCACD` and `expire_on_contact` at `0x143EBEBAB`. Collision-to-expiration dispatch and event order remain unverified.

## Block random offset

The `minecraft:random_offset` name is at file offset `0x1083C1DF` and VA `0x15083D7DF`, with lookup references at `0x14A2B42C2` and `0x14A2B4378`. The range `0x14A938200`–`0x14A938B41` contains floating-point comparisons and six distinct diagnostics for X, Y and Z collision-box minima and maxima. Multiblock restriction diagnostics appear at `0x14A2F9D1C` and `0x14A2FB678`. The seed formula and placement behavior remain unverified. Microsoft documents coordinate-based seeding separately. [Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_random_offset?view=minecraft-bedrock-stable)

## Legacy expression string precision

The ordinary `%.Ns` format branch is at `0x140DCAEC0`. It calls an unsigned base-10 parser at `0x140DCAF10`, then uses the lesser of parsed N and the existing byte length, or all bytes on parser failure, at `0x140DCAF1B`–`0x140DCAF33`. The branch forwards the pointer and length at `0x140DCAF6A`–`0x140DCAF78` without a Unicode boundary walk. Live form binding and display remain unmeasured. The corresponding 1.26.70.3 branch at `0x140DA5F80` is recorded under NB-735 / EXP-24. [1.26.70.3 expression notes](../native-binary/json-ui-1.26.70.3/17-expressions.md)
