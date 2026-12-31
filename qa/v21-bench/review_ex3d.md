# Review: /home/user/work/w29/dev/src/demo/ex3d.js (diff from f41acfa)

No P1 found.

**P2-1. `FS2`: possible NaN pixels where a surface faces the camera** (confidence 85)
`nv=max(dot(N,V),.001)` ... `pow(1.-nv,5.)`. Two normalised vectors can dot to just over 1 (23% of identical pairs in a float32 simulation). `pow` of a negative base is undefined in GLSL ES, so a real GPU may show isolated black or white pixels that twinkle. No error is raised, so no fall-back catches it. Not seen in the software renderer; unproven on iPhone.
Fix: `nv=clamp(dot(N,V),.001,1.)`, and `q=clamp(dot(N,H),0.,1.)`.

**P2-2. `tick`: a governor change on a skipped refresh is lost** (confidence 95, simulated)
`gov.note(gap)&&gov.plain&&fx)quit();`. `note()` returns true once per change, but this branch never calls `size()`. At steady 60 or 120 Hz the switch to fast lands on note 41, a skipped refresh: 60 pictures a second starts but ratio 3 is never applied. If a different start did apply it, a fall during a hold is lost the same way, leaving a ratio-3 canvas the phone could not afford.
Fix: set `dirty=true` when `note()` is true in either branch; before `paint()`: `if(dirty){dirty=false;if(gov.plain&&fx)quit();size();}`.
Caution: this turns ratio 3 on for most phones for the first time. Have `px()` return `PX` when fast until that is seen on the device.

**P2-3. `weigh`: one stall drops the studio for that mount** (confidence 80)
`(!i||best<120)` then `if(a>=120||ms()>40)`. One first try of 120 ms or more (garbage collection, GPU process waking) skips the second. The figure goes plain at ratio 1.5, softer than the old ratio 2. Safari's coarse timer is not a problem at these thresholds.
Fix: always take the second try unless the first exceeds about 400 ms.

**P3-1. `FS2` `uniform sampler2D tex,dep`**: samplers default to `lowp`. If a driver uses half-float, depth is off by up to about 2 mm; the bias should hide it. Fix: `uniform highp sampler2D dep;`.

**P3-2. `quit()`**: `fx=null` deletes nothing; about 3 MB of targets plus programs wait for garbage collection or `destroy()`. Fix: delete textures, framebuffers, depth buffers and programs.

**P3-3. `down`**: a third finger during a pinch can change which pointers `k[0]`, `k[1]` are, so zoom jumps. Fix: `if(k.length>2)return;` and store both ids in `pinch`.

**P3-4. `touch-action:pan-y`**: a vertical two-finger pinch may be taken as page scroll and cancelled. It cleans up, and double tap still works; accept.

## Checked
- By reading: depth packing, non-power-of-two target, no feedback loop, state restored after the shadow pass, attributes, uniforms, loops, varyings. The governor falls back at most twice. Pause stops the loop; reduced motion draws only on demand. No stuck pointer or scroll trap found.
- By running (Chromium, software): a refused shader, an incomplete framebuffer and a first-frame GL error each drew the plain figure. The studio frame broke no premultiplied alpha. Screenshots with and without the flag look right.
- Not proven: Safari/Metal precision, speed, heat, pinch and context loss on a device. WebKit was not run.

## Verdict
Safe for his phone after the one-line P2-1 clamp. Refused shaders, buffers and first-frame driver errors do fall back to the plain picture, and I found no path to a blank or frozen figure. The fall-back cannot see wrong pixels, so P2-1 should go in first. P2-2 and P2-3 cost sharpness or the studio look, not the figure, and can follow.
