# Product

<!-- impeccable:product-schema 1 -->
<!-- Written from the team's Conrad brief ("Conrad 2026- OCCA") and Armaan's instructions. Inferred, not yet confirmed in an interview: marked (inferred). -->

## Platform

web

## Users
- Conrad Challenge 2026-27 Innovation Stage judges (Energy & Environment). They read the site on a laptop, with the written entry open next to it, and score the innovation, the evidence and the business case.
- Later (inferred): facilities heads and owners of Mumbai offices, coaching centres and gyms, deciding whether to host a free metered pilot.

## Product Purpose
OCCA (Occupancy-Controlled Cooling Automation) is a small retrofit device. It counts the people in a room with a camera and controls the room's existing split AC by infrared, the way its remote does. Empty for 3 minutes: AC off. Small group: warmer setpoint, from the India Model for Adaptive Comfort. The site has to show what it does, that it works (two metered tests: 36.4% and 25.6%), what its limits are, and that the team has a real plan.

## Positioning
Counts people (not motion) and works with the AC already on the wall. Rivals either detect motion only (Sensibo, PIR switches), run schedules (BroadLink, Okos), or are built into new ACs (Mitsubishi 3D i-see).

## Operating Context
Indian commercial rooms whose headcount changes all day: meeting rooms, coaching centres, gyms. Hot, humid climate. Hardware sits high on a wall. Works offline; no image is stored.

## Capabilities and Constraints
- Version 2: Raspberry Pi Zero 2 W, wide-angle camera, DHT11, small OLED, two IR LEDs on a BC547 driver, 5 V. ₹3,514 in parts.
- Tested on one AC brand (Blue Star), one room, for hours not weeks. Test 2's baseline is estimated.
- Open: selling price (placeholder), Blue Star partnership (planned, not agreed), Sarthak's details, team email.

## Brand Commitments
- Name: OCCA. Styling, logo and colours are proposals until Armaan approves.
- Voice: short plain sentences, British spelling. No hype words, no em dashes, no groups of three for rhythm, no "not just X, but Y". State the limits. Always show 25% next to 36%.
- Reference sites (craft bar, not the look): past Conrad winners, Aphelion closest.

## Evidence on Hand
- public/images/occa-v2-device.jpg (real device photo), liveview-*.jpg (live view, faces blurred; public use not yet approved).
- Test data and sources in src/data/content.ts.
- No testimonials, customers or partners. Do not invent any.

## Product Principles
- Show the meter: every claim traces to a measurement or a source.
- Professional and quiet: judges should find any fact in seconds.
