# Windows BDS 1.26.70.3 Player.addExperience

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`.

The `addExperience` name is at file offset `0xBC09D94`. Registration at VAs `0x1487CFD59`–`0x1487CFEB8` links wrapper `0x1488116A0`. The conversion helper uses signed `cvttsd2si` at `0x140830924`. The wrapper copies the argument at `0x148811A10` and passes it to a player virtual call at `0x148811A13`. A negative argument reaches that call on the traced path. Internal clamping, final return values, and changes to level or XP are unverified.

## Player.getTotalXp

The name is at file offset `0xBBBB242`. Registration at VA `0x1487CF0A8` reaches the common call at `0x1487CF1FF`. Table `0x14BABA140` points to wrapper `0x14880F760`, with lookup at `0x14880FA13` and integral conversion at `0x14880FA20`. The total-XP formula remains unverified. The separate `addExperience` wrapper loads the vtable slot at offset `+0x6B8` at `0x148811A06`. The target implementation remains unresolved.
