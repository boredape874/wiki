# Windows client 1.26.71.1 static findings

SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Addresses below are PE VAs unless identified as file offsets.

## Particle lifetime and collision

The `particle_lifetime_events` and `particle_motion_collision` names are referenced at `0x143893654` and `0x143893876` within the same .pdata range `0x1438923B0`–`0x143893920`, using helper `0x143868030`. Separate field lookups reference `expiration_event` at `0x143EBCACD` and `expire_on_contact` at `0x143EBEBAB`. Collision-to-expiration dispatch and event order remain unverified.

## Block random offset

The `minecraft:random_offset` name is at file offset `0x1083C1DF` and VA `0x15083D7DF`, with lookup references at `0x14A2B42C2` and `0x14A2B4378`. The range `0x14A938200`–`0x14A938B41` contains floating-point comparisons and six distinct diagnostics for X, Y and Z collision-box minima and maxima. Multiblock restriction diagnostics appear at `0x14A2F9D1C` and `0x14A2FB678`. The seed formula and placement behavior remain unverified. Microsoft documents coordinate-based seeding separately. [Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_random_offset?view=minecraft-bedrock-stable)

## Legacy expression string precision

The ordinary `%.Ns` format branch is at `0x140DCAEC0`. It calls an unsigned base-10 parser at `0x140DCAF10`, then uses the lesser of parsed N and the existing byte length, or all bytes on parser failure, at `0x140DCAF1B`–`0x140DCAF33`. The branch forwards the pointer and length at `0x140DCAF6A`–`0x140DCAF78` without a Unicode boundary walk. Live form binding and display remain unmeasured. The corresponding 1.26.70.3 branch at `0x140DA5F80` is recorded under NB-735 / EXP-24. [1.26.70.3 expression notes](../native-binary/json-ui-1.26.70.3/17-expressions.md)

The string precision branches at `0x140DA5F80` in 1.26.70.3 and `0x140DCAEC0` in 1.26.71.1 match for 89 contiguous bytes in the hash-verified binaries.

## Legacy expression logical precedence

The classifier matches the three-byte `and` at `0x140DC6CDB` through `0x140DC6D01` and produces token 1 at `0x140DC6FE7`. The `or` comparison at `0x140DC6E56` produces token 2 at `0x140DC6FF3`. Both tokens have rank 1 in the range `0x140DC92CF` through `0x140DC934D`. The unsigned comparison at `0x140DC9336` and `ja` at `0x140DC9339` defer only a strictly higher next rank. Equal ranks reach the reducer at `0x140DC9347`. The old `0x140DA438F` and new `0x140DC92CF` sequences match for 131 contiguous bytes. Live binding and display remain unmeasured.

## Entity.getAABB

The name is at file offset `0x10B48DEC`. Registration at `0x14BF976EC` through `0x14BF977AD` links callback `0x14BFC9F60`. The callback reads bounds at `0x14BFC9F80` through `0x14BFC9F97`, computes the center and half-extents at `0x14BFC9FD2` through `0x14BFC9FEE`, and stores six floats at `0x14BFC9FFF` through `0x14BFCA00C`. The documented preview `getHitboxes` API is separate and its native registration was outside this trace.

## Stock JSON UI screen name and child traversal

The comparison uses Windows client 1.26.70.3 SHA-256 `5c4e95001e6c63124f01c3dd0c45e2c740ea06c8303efe7a86cd2dc3a573efe2` and the Windows client 1.26.71.1 build identified above.

- The stock screen-name consumer uses the accessor at `0x147966E25` in 1.26.70.3 and `0x14798C855` in 1.26.71.1. The following checks compare the length with 10 and the name bytes with `hud_screen`. The stack selection and the producer of menu names remain unverified.
- The stock child-list traversal at `0x14641A69D` in 1.26.70.3 and `0x14643FA4D` in 1.26.71.1 matches for 75 contiguous bytes. The traversal reads begin and end at control offsets `+0x98` and `+0xA0`, then walks 16-byte records with the child pointer first. The scene-to-root relationship and live layout metrics were outside this static comparison.

In the stock legacy scene rendering path, slot `+0x98` of the 1.26.70.3 table at `0x150522330` points to render at `0x1464436D0`. Its 1.26.71.1 counterpart at `0x15054A560` points to `0x146468A80`. The first 24 slots, including the no-op pattern, and the distinctive view call corroborate the match. In 1.26.71.1, render loads the view from receiver offset `+0x40` at `0x146468B8F` through `0x146468B97` and calls stock view traversal. The view consumer at `0x14644E888` through `0x14644E917` reads the tree from view offset `+0x50`, the reference-count owner from tree offset `+0x10` and the root from tree offset `+0x8`. It passes that root into the child traversal described above. The consumer entry at `0x1464294D8` in 1.26.70.3 and `0x14644E888` in 1.26.71.1 matches for 55 contiguous bytes. Active scene selection, live UI and MCP output, and patch compatibility remain outside this static trace.

## Player inventory slot count

Site page: `docs/design/invui/player-inventory-slot-count.mdx`.

- The player constructor at `0x143391DA0` creates the inventory container (vtable `0x150417060`) and sizes its item vector to 36 at `0x143394407`. The vector is at container offset `+0x198` with 0x98-byte elements.
- In that vtable, slot `+0xA0` (`0x142698E00`) returns the vector length, and slot `+0x1B0` (`0x143575FC0`) resizes the vector to its argument without a bounds check.
- The client `InventoryContent` handler is at `0x143F1B240`. Its window 0 branch, `0x143F1B5C3` through `0x143F1B749`, compares the container size with the packet's item count, calls the resize slot at `0x143F1B619` when they differ, then sets every slot. No upper or lower limit appears in this branch.
- The window 124 branch of the same handler accepts exactly 57 items.
- The client `InventorySlot` handler is at `0x143F19F10`. Its window 0 branch at `0x143F1A331` skips the packet when the slot is not below the current size.

A runtime hook on `0x143575FC0` recorded calls with 36, 45, 27 and 54 as packets of those lengths arrived, each returning to `0x143F1B61F`. A second packet of the same length caused no call.

### Minimum of 9 slots

No explicit check keeps the inventory screen closed below 9 slots. Opening it fails on an unchecked subtraction.

- The `ContainerOpen` handler at `0x143F194A0` reaches the container manager setup at `0x147E72580`, which calls the manager's initializer through vtable slot `+0xB0`.
- The initializer for the inventory and the crafting table is at `0x147E75630`. It reads the player inventory size through slot `+0xA0` (return address `0x147E75887`) and builds container models with the constructor at `0x147E82840`, whose third argument is the slot count.
- The hotbar model (container ID 28) gets the constant 9 at `0x147E7591A`. The inventory model (container ID 29) gets the size minus 9 at `0x147E75A03`. The combined model (container ID 12) gets the full size.
- The constructor sign-extends the count to 64 bits at `0x147E82A4A` and passes it to the vector resize at `0x141E5C820`, which compares it as unsigned. A negative count takes the growth path through `0x141E8F230`, which throws `std::length_error` with the text `vector too long`.
- The function at `0x142B91940`, which runs the packet handlers, catches the exception. The unwind target is `0x142B932ED`, the return address of the handler call.
- The initializer at `0x147E745A0`, used by the chest, has the same constant 9 and the same subtraction at `0x147E7475A`. The initializers at `0x147E79730` and `0x147E7AEB0` contain the same pattern and were not run. Those at `0x147E7F700` and `0x147E809A0` use the constants 9, 27 and 36 instead.

Runtime hooks on these functions recorded the following. The inventory was opened with 0, 8, 9 and 10 slots, the chest and the crafting table with 8 and 9. The hooks did not cover the crafting table at 9 slots, which opened.

| Screen | Slots | Count for container 29 | Outcome |
|---|---|---|---|
| Inventory | 10 | 1 | Initializer returned, screen opened |
| Inventory | 9 | 0 | Initializer returned, screen opened |
| Inventory | 8 | -1 | `length_error`, screen stayed closed |
| Inventory | 0 | -9 | `length_error`, screen stayed closed |
| Chest | 9 | 0 | Initializer returned, screen opened |
| Chest | 8 | -1 | `length_error`, screen stayed closed |
| Crafting table | 8 | -1 | `length_error`, screen stayed closed |

After a chest or crafting table failure, later `ContainerOpen` packets for either block entered and left the handler without reaching `0x147E72580`, also with 36 slots, until the client reconnected. A server `ContainerClose` for the chest's window did not clear this. The state that blocks them was not located. The inventory screen is not affected.

### HUD slot limit

The HUD reads its own container manager, not the inventory container.

- The HUD manager's vtable is at `0x1505F6960`. Its initializer, slot `+0xB0`, is `0x147E7D2B0`. It reads the player inventory size through slot `+0xA0` (called at `0x147E7D35C`) and builds one model with container ID 28 and that size at `0x147E7D38B`.
- The initializer runs from the player function at `0x1433BC280` (vtable slot `+0x698`), called at `0x142B43DF7` while the client handles the join. A hook during a join recorded one call, with size 36.
- A scan for other calls through slot `+0x698` found none that could be tied to the player object. The one at `0x146778501` uses the return value as a boolean for a UI variable, so it belongs to a different class.
- With the hook active, `InventoryContent` with 54 items, a dimension change, a death and a respawn caused no second call.
- The container's item getter (slot `+0x38`, `0x143C598C0`) is bounded by the current container size. With 54 slots, drawing the HUD caused no calls to it for slots 9 and up.
