# Frontend polish backlog

Corrections Pedro asked for after reviewing the animation overhaul, with the cause of each one and a suggested fix.

- **Status (2027-01-02):** all items except real-device mobile/tablet scrolling are implemented and verified in Chrome. Delete this file after confirming scrolling on a phone and tablet.
- **Baseline:** line numbers refer to the commit that added this file. They will drift as soon as files change.
- **Evidence:** causes marked *measured* were reproduced in Chrome against the current `dist/` build. Causes marked *from code* were only read in the source. Fixes marked *tried* were tested by injecting CSS or JS into the running page; the others are untested proposals.

## Contents

1. [Order of work](#order-of-work)
2. [Decisions](#decisions)
3. [Hero](#hero)
4. [Header](#header)
5. [Shared pieces](#shared-pieces): icons, links, cards, Brazil → France bridge
6. [Sections](#sections)
7. [Buttons](#buttons)
8. [Mobile and tablet performance](#mobile-and-tablet-performance)
9. [Also found](#also-found)
10. [Before finishing](#before-finishing)

## Order of work

Each step can be done and committed alone. The first two fix the worst problems with the smallest changes.

| Step | Items | Why here |
| :--- | :--- | :--- |
| 1 | H1 photo, P1 theme switch | Largest visible and performance gains |
| 2 | N1 header indicator, H2 badge position, S1 Technical Skills bar, S2 pill flicker, H4 `+` marks in hero and Contact, S4 project dot | Small, isolated bug fixes |
| 3 | C2 links | One component replaces links that each section styles on its own |
| 4 | C1 icons, then B1 buttons | The buttons reuse the icon component |
| 5 | C3 card glow | One component replaces ten copies of the card classes |
| 6 | C4 bridge, H3 name, H5 scroll arrow, S3 aligned descriptions | Visual refinements |

## Decisions

Settled with Pedro on 2027-01-01.

| # | Topic | Decision |
| :--- | :--- | :--- |
| D1 | Underline animation (C2) | Text links may animate `background-size`, as the one exception to the compositor-only rule. `AGENTS.md` already records it. |
| D2 | Descriptions in a row of cards (S3) | Line up their **middles**. The gap this leaves between a title and a short description is intended. |
| D3 | `+` corner marks (H4) | Remove them from the hero **and** from the Contact card. |
| D4 | Card glow strength (C3) | Slightly stronger than the project cards today, and the same on every card, projects included. |
| D5 | Brazil–France arrow (C4) | One way, Brazil → France. The choice was delegated; the reasons are in C4. |

---

## Hero

### H1. Photo looks noisy

- [x] **Asked:** the portrait should render cleanly again.

**Cause (measured).** Two things combine in [HeroSection.tsx:292-297](../src/components/HeroSection.tsx#L292-L297):

1. The browser downloads the original 3812×3812 photo, a **9.6 MB** JPEG, and shows it at 376 px.
2. The new scroll parallax puts a `transform` on the `<img>`. The graphics card then shrinks the photo about ten times without smoothing it, which creates the grain.

| Version | Grain on the plain backdrop | Download |
| :--- | ---: | ---: |
| Current | 2.49 | 9,586 KB |
| Markup before the overhaul (no `transform`) | 0.47 | 9,586 KB |
| Current markup with an 864 px photo | 0.44 | 32 KB |

**Fix (tried).** Ask Cloudinary for the right size. In [assets.ts](../src/config/assets.ts), add a helper that inserts `c_limit,w_<width>,q_auto,f_auto` after `/image/upload/` and returns any non-Cloudinary URL unchanged. Use it for a `srcSet` of 480, 864 and 1296 px, with `sizes` matching the 256, 320 and 384 px circles plus the 12% the image overflows them.

**Fix the photo's hover zoom at the same time (measured).** Hovering no longer enlarges the photo, because the parallax writes an inline `transform` that overrides `group-hover:scale-105`. The 700 ms CSS transition on the same element also delays the parallax. Put the parallax on a wrapper and keep the zoom and its transition on the `<img>`.

**Done when:** the photo is clean at rest, while scrolling and on hover, at 1× and 2× screen density, and the download is under 100 KB.

### H2. Brazil → France badge is off-centre

- [x] **Asked:** centre it under the photo again.

**Cause (measured).** The badge sits 52 px too far right, exactly half its width. It is centred with the class `-translate-x-1/2`, but Framer Motion finishes its entrance by writing `transform: none`, which erases that class ([HeroSection.tsx:301-314](../src/components/HeroSection.tsx#L301-L314)).

**Fix.** Centre with a plain wrapper (`absolute -bottom-2 inset-x-0 flex justify-center`) and animate the badge inside it. The badge's content becomes the shared bridge from C4.

**Done when:** the centres of the badge and the photo differ by less than 1 px at all screen sizes.

### H3. Name: zoom on hover, surname on its own line

- [x] **Asked:** bring back the zoom, and put "Lubaszewski Lima" entirely on the second line.

**Cause (from code).** The overhaul removed `whileHover={{ scale: 1.08 }}` from the name ([HeroSection.tsx:118-131](../src/components/HeroSection.tsx#L118-L131)). Adding it back to the `<h1>` would not be enough: the reveal animation wraps it in `overflow-hidden`, so the enlarged name would be cut off.

**Fix.**

- **Zoom:** wrap the whole `MaskedReveal` in a `motion.div` with `whileHover={{ scale: 1.08 }}`, `w-fit mx-auto lg:mx-0` and `origin-center lg:origin-left`. The mask then grows with the name and nothing is clipped.
- **Second line:** make the surname `block w-fit whitespace-nowrap mx-auto lg:mx-0`. `w-fit` keeps the red gradient the width of the text. Keep the `{' '}` so screen readers still hear separate words.
- **Size (measured):** use `text-4xl sm:text-5xl xl:text-6xl`, moving the largest size from `lg` to `xl`. At 1024 px wide, the surname needs 484 px and the column has 441 px.

**Done when:** the name takes exactly two lines from 320 px up. At 320 px the surname fills the whole 291 px column, so check that size in particular.

### H4. Remove the `+` marks from the hero and the Contact card

- [x] **Asked:** keep the line under the header, remove the `+` at both ends, and remove the two in the corners of the Contact card.

**Fix.** Delete the two `<span>` elements at [HeroSection.tsx:94-99](../src/components/HeroSection.tsx#L94-L99), keeping the `HairlineRule` above them, and the two at [ContactSection.tsx:83-95](../src/components/ContactSection.tsx#L83-L95) with their comment.

### H5. Scroll cue has no arrow tip

- [x] **Asked:** keep the animation, add the arrow at the end of the line.

**Fix.** In [HeroSection.tsx:331-348](../src/components/HeroSection.tsx#L331-L348), add a 12 px `ChevronDown` touching the bottom of the track. The track is `overflow-hidden`, so the arrow must be its sibling, not its child. Give it a 2 px downward nudge timed to when the red segment arrives (1.6 s loop, 0.25 s pause), stopped by the same `isHeroInView` and reduced-motion checks.

---

## Header

### N1. Indicator bounces before reaching the clicked section

- [x] **Asked:** the bar should glide straight to the clicked title.

**Cause (measured).** A click marks the right section as active, and the smooth scroll then passes over other sections. The scroll observer marks each of those as active too, so the bar chases them. It changed direction twice on every click tested, even between neighbours. Clicking Contact from About gave:

`Contact → About → Skills → Experience → Education → Projects → Contact`

The code is the click handler at [Header.tsx:106-116](../src/components/Header.tsx#L106-L116) and the observer at [Header.tsx:64-97](../src/components/Header.tsx#L64-L97).

**Fix.**

1. On click, store the target in a ref. While it is set, the observer saves what it sees but does not change the active section.
2. Clear the ref once no `scroll` event has arrived for about 150 ms, then apply the last section the observer saw. This also covers a visitor who interrupts the scroll.
3. Move the scrolling into one `scrollToSection(id)` helper, used by the header and by `Alt+1…6` in [useKeyboardNavigation.ts:23-29](../src/hooks/useKeyboardNavigation.ts#L23-L29). Route the hero's `#contact` and `#about` links through it as well, so the bar does not sweep through every section on the way.

**Simplify the observer.** It compares how much of each section is visible, which favours short sections over tall ones. Watching a single line instead (`rootMargin: '-35% 0px -65% 0px'`, threshold 0) leaves one section active at a time. Also select Contact at the bottom of the page: in a 1440 px tall window, the page end currently leaves Projects highlighted (measured).

**Done when:** every click moves the bar once, in one direction, and normal scrolling still updates it.

---

## Shared pieces

Most requests repeat across sections. Four shared pieces cover them and stop the styles from drifting apart again. Add each new file to the coverage list in [vitest.config.ts](../vitest.config.ts).

### C1. Animate every Lucide icon

- [x] **Asked:** give every icon the drawing animation of the Focus Areas, on phones and tablets too.

**Cause (from code).** The animation exists only for `.focus-icon-tile` ([index.css:336-367](../src/index.css#L336-L367)), and a `(hover: hover) and (pointer: fine)` query turns it off on touch screens.

**Fix.** Create `AnimatedIcon`, used as `<AnimatedIcon icon={Globe} size={18} />`:

- Reuse `stampSvgStrokeLengths` from [DynamicIcon.tsx:29-51](../src/components/DynamicIcon.tsx#L29-L51). `DynamicIcon` keeps its loading logic and shares the same CSS.
- Mark the element that triggers the drawing with a class such as `icon-scope`: the card for a card's icon, the button or link for its own icon. Avoid Tailwind's `group` here, because a button inside a card would then animate whenever the card is hovered.
- **With a mouse:** draw on hover and on keyboard focus.
- **On touch:** draw once when the icon scrolls into view, and again on tap. Never loop.

**Cost (measured).** On an emulated phone with the processor slowed 4×, 8 icons drawing at once dropped no frames, and 30 caused one 50 ms frame. Stagger them so about 8 run together.

**Icons to convert**

| Where | Icons | Trigger |
| :--- | :--- | :--- |
| [LanguageSelector.tsx:41](../src/components/LanguageSelector.tsx#L41) | Globe | Button |
| [ThemeToggle.tsx:29,39](../src/components/ThemeToggle.tsx#L29) | Moon, Sun | Button, and when they swap |
| [Header.tsx:234,245](../src/components/Header.tsx#L234) | X, Menu | Button, and when they swap |
| [HeroSection.tsx:113](../src/components/HeroSection.tsx#L113) | MapPin | Location badge |
| [HeroSection.tsx:160,162,176](../src/components/HeroSection.tsx#L160) | Mail, ArrowRight, Download | Main buttons |
| [HeroSection.tsx:206,225,242](../src/components/HeroSection.tsx#L206) | LinkedIn, GitHub, Mail | Each round button |
| [SkillsSection.tsx:64,104](../src/components/SkillsSection.tsx#L64) | Wrench, Users | Card |
| [ExperienceSection.tsx:84,94](../src/components/ExperienceSection.tsx#L84) | Briefcase, MapPin | Card |
| [VolunteeringBlock.tsx:61,67](../src/components/VolunteeringBlock.tsx#L61) | HeartHandshake, MapPin | Card |
| [EducationSection.tsx:58,139](../src/components/EducationSection.tsx#L58) | Globe, GraduationCap | Card |
| [ProjectsSection.tsx:318](../src/components/ProjectsSection.tsx#L318) | GitHub | "View more" button |
| [ContactSection.tsx:105,107,143,168](../src/components/ContactSection.tsx#L105) | Mail, ArrowRight, LinkedIn, GitHub, MapPin | Each button or badge |
| [BackToTop.tsx:69](../src/components/BackToTop.tsx#L69) | ArrowUp | Button |
| [KeyboardShortcutsHelp.tsx:121,132,182](../src/components/KeyboardShortcutsHelp.tsx#L121) | Keyboard (two), X | Dialog opening, buttons |
| [ResumeDownloadAlert.tsx:43,55](../src/components/ResumeDownloadAlert.tsx#L43) | AlertCircle, X | Alert appearing, button |

The small ↗ arrows on links belong to C2. The Brazil → France curve belongs to C4.

### C2. One link style with underline and arrow

- [x] **Asked:** put the arrow closer to the text so it never covers the next character, animate the arrows that are still, underline almost every link, and keep the underline's thickness constant.

**Causes**

- **Arrow covers the next character (measured).** It starts 4 px from the text, then moves 4 px past the end of the link.
- **Underline changes thickness (measured).** It is 1.5 px high. It covers 2 px while moving and snaps to 1 px when it stops ([index.css:237-242](../src/index.css#L237-L242)).
- **Missing animations (from code).** Each section styles its links separately:

| Link | Underline | Arrow moves |
| :--- | :---: | :---: |
| Experience company, [ExperienceSection.tsx:103](../src/components/ExperienceSection.tsx#L103) | Yes | On card hover, not link hover |
| Achievements, [SkillsSection.tsx:157,176](../src/components/SkillsSection.tsx#L157) | Yes | On row hover, not link hover |
| Double Degree, [EducationSection.tsx:89,103](../src/components/EducationSection.tsx#L89) | Yes | **No** |
| Education institution, [EducationSection.tsx:152](../src/components/EducationSection.tsx#L152) | **No** | **No** |
| Volunteering organisation, [VolunteeringBlock.tsx:84](../src/components/VolunteeringBlock.tsx#L84) | **No** | **No** |
| Project title, [ProjectsSection.tsx:265](../src/components/ProjectsSection.tsx#L265) | Appears at once | **No** |
| 404 page, [NotFound.tsx:16](../src/pages/NotFound.tsx#L16) | Always on | No arrow |

**Fix.** Create `ExternalTextLink` and use it for every external link in the table. It contains the text, the arrow and the translated "opens in a new tab" label for screen readers. The 404 link is internal, so give it only the underline class.

- **Underline (tried):** a 1 px `linear-gradient(currentColor, currentColor)` background growing from `0 1px` to `100% 1px`. It stayed 1 px throughout and continued onto the second line of long project titles. This is the exception agreed in D1.
- **Arrow:** 2 px after the text, moving diagonally by 1.5 px up and right, with 2 px reserved after it. Keep it out of the underline, and glue it to the last word so it never wraps alone.
- **Trigger:** the link's own hover or focus, never the card or row around it.
- **Layout:** keep the link `inline`. The current `inline-flex` prevents wrapping and lifts the Double Degree links 2 px above the sentence around them (measured).

### C3. Red glow following the pointer on every card

- [x] **Asked:** use the project cards' radial glow on every card, slightly stronger than it is now, projects included.

**Cause (from code).** Only [ProjectsSection.tsx:228-230](../src/components/ProjectsSection.tsx#L228-L230) has the `card-spotlight` class and the pointer handler it needs.

**Fix.** Create a `SurfaceCard` component holding the lift, the red top line, the glow and the pointer handler. Use it in place of the repeated classes:

| Card | File |
| :--- | :--- |
| Biography, Focus Areas | [AboutSection.tsx:49,85](../src/components/AboutSection.tsx#L49) |
| Technical Skills, Soft Skills, Achievements | [SkillsSection.tsx:57,97,138](../src/components/SkillsSection.tsx#L57) |
| Experience and Volunteering | [TimelineItem.tsx:66](../src/components/TimelineItem.tsx#L66) |
| Double Degree, each degree | [EducationSection.tsx:52,136](../src/components/EducationSection.tsx#L52) |
| Projects | [ProjectsSection.tsx:227](../src/components/ProjectsSection.tsx#L227) |
| Contact | [ContactSection.tsx:82](../src/components/ContactSection.tsx#L82) |

**Change how the glow moves before spreading it.** Today each pointer movement updates two CSS variables on the card, which makes the browser restyle everything inside it and repaint the gradient. That gets expensive on a card with 43 skill pills. Use a fixed 720 px gradient element inside the card and move it with `transform`, at most once per frame. This also follows the compositor-only rule in `AGENTS.md`.

**Strength.** Raise `--spotlight-tint` from 0.08 to **0.10** in the light theme ([index.css:53](../src/index.css#L53)) and from 0.14 to **0.17** in the dark theme ([index.css:115](../src/index.css#L115)).

**Layer.** The glow is drawn over the text today. That has to change in the dark theme only, or the stronger value makes text harder to read than the 4.5:1 minimum. Calculated at the centre of the glow:

| Theme and strength | Layer | Grey text on the card | Red text on a project tag |
| :--- | :--- | ---: | ---: |
| Light, 0.10 | Over the text, as now | 4.58 | 4.78 |
| Light, 0.10 | Behind the text | **4.29** | 4.78 |
| Dark, 0.17 | Over the text, as now | **4.34** | **4.36** |
| Dark, 0.17 | Behind the text | 5.00 | 4.91 |

So keep it over the text in the light theme and put it behind in the dark one: `isolation: isolate` on the card, and `z-index: -1` on the glow under `.dark`. Add both strengths to `textContrast.test.ts`, so that a later change cannot break this unnoticed.

The glow stays off on touch screens and under reduced motion.

### C4. One Brazil → France bridge

- [x] **Asked:** use the same graphic in the hero and the Double Degree card, with a smaller curve and an arrow.

**Cause (from code).** They are two separate drawings: a text `→` in the hero, and a 48 px curve without a tip in [EducationSection.tsx:65-81](../src/components/EducationSection.tsx#L65-L81).

**Decision: one arrow, Brazil → France.** At this size two arrowheads crowd the curve and read as "exchange" or "sync". One arrow reads as a journey, matches the original hero badge, and tells the same story in both places.

**Fix (drawing tried).** Create `CountryBridge` with the two flags and this 28 px curve:

```tsx
<svg width="28" height="14" viewBox="0 0 28 14" fill="none" aria-hidden="true">
  <path d="M 2 11 Q 13 0 25 9.5" />               {/* curve */}
  <path d="M 19.6 9.9 L 25 9.5 L 24.3 4.1" />     {/* arrowhead */}
</svg>
```

Use a 1.5 px rounded stroke in `hsl(var(--primary))`. The curve draws first and the arrowhead follows. It plays when scrolled into view, and again on hover or tap of the badge or card, like the icons in C1.

---

## Sections

### S1. Technical Skills: ugly red line on hover

- [x] **Asked:** make its hover look like the Soft Skills card.

**Cause (measured).** The card has a permanent 4 px red top border ([SkillsSection.tsx:57](../src/components/SkillsSection.tsx#L57)). On hover, `.card-elevated:hover` fades every border to 28% opacity, so that bar turns pink while the animated 2 px line draws under it.

**Fix.** Remove `border-t-4 border-t-primary`. The card then matches Soft Skills.

**Same bug elsewhere (measured on Double Degree).** The permanent left bars of Double Degree and Achievements share this rule and also turn pink on hover. Add `hover:border-l-primary` to both, or build it into `SurfaceCard` as an `accent="left"` option.

### S2. Skill and language pills flicker

- [x] **Asked:** remove the flicker when moving between pills.

**Cause (calculated from the theme colours).** Text and background change colour together over 200 ms. In the light theme they cross halfway: contrast drops to about **1.05:1** and the word disappears for a moment. The skill pills in the dark theme never fall below 5:1. In the language pills, the level ("Native") also changes at a different speed, 150 ms against 200 ms.

**Fix.** In [SkillsSection.tsx:86,126](../src/components/SkillsSection.tsx#L86) and [AboutSection.tsx:62-68](../src/components/AboutSection.tsx#L62-L68):

- Fade only the background, over about 120 ms.
- Switch the text colour in one step at about 60% of the fade (`transition: color 0s 70ms`). Contrast then stays near 3:1 or better for the skill pills.
- Use the same timing for the language name and its level.

Put this in one `.pill` class shared by all three lists. The contact location badge, the hero location badge and the keyboard button also fade to solid red, so check them for the same effect.

### S3. Align descriptions across a row of cards

- [x] **Asked:** in Education and Projects, centre the descriptions relative to each other within each row.

**Cause (measured).** Each card lays itself out alone, so a longer title pushes its description down. In the first Education row, the middles of the three descriptions sit at 291, 305 and 239 px.

**Fix (tried on Education: 347, 347 and 347 px).** Share the rows between cards with CSS `subgrid`:

- **Education:** two shared rows, heading block and description.
- **Projects:** four shared rows: number, title, description, tags.
- Each `<li>` spans those rows with `grid-rows-subgrid`, and so does every wrapper down to the `<article>`. In Education, `AnimatedItem` adds a wrapper, so make the `<li>` itself the animated element.
- Give the description `self-center`. Short texts then sit lower, which is intended (D2).
- Set the grid's vertical gap to 0 and space the cards with a bottom margin on each `<li>`. Otherwise the gap also appears inside the cards.

On one-column phones nothing changes. In Projects, check that the filter animation still works, since that layout was not tried.

### S4. Project cards: no arrow in the corner

- [x] **Asked:** on hover, the corner dot should disappear without turning into an arrow.

**Fix.** In [ProjectsSection.tsx:250-260](../src/components/ProjectsSection.tsx#L250-L260), keep the dot and let it fade and shrink on card hover. Remove the `ArrowUpRight` beside it and both `.dot-arrow-cue-icon` rules in [index.css:304-323](../src/index.css#L304-L323); the rule for `.dot-arrow-cue-dot` in the same block stays. The title keeps its own ↗.

---

## Buttons

### B1. Animate the keyboard button, and check the others

- [x] **Asked:** animate the keyboard button and audit the rest.

| Button | Today | Add |
| :--- | :--- | :--- |
| **Keyboard shortcuts**, [KeyboardShortcutsHelp.tsx:177](../src/components/KeyboardShortcutsHelp.tsx#L177) | Colour only | Lift, icon drawing, and the `?` key pressing down 1 px |
| **Close alert**, [ResumeDownloadAlert.tsx:49](../src/components/ResumeDownloadAlert.tsx#L49) | Colour only | `icon-button` style and icon drawing |
| **Project filters**, [ProjectsSection.tsx:165](../src/components/ProjectsSection.tsx#L165) | Colour and sliding pill | Lift on hover |
| **Mobile menu links**, [Header.tsx:279](../src/components/Header.tsx#L279) | Colour only | Press feedback |
| **Language menu items**, [LanguageSelector.tsx:45](../src/components/LanguageSelector.tsx#L45) | Instant highlight | Short background fade |
| **Logo**, [Header.tsx:161](../src/components/Header.tsx#L161) | Colour only | Small pulse of the red dot |
| **Back to top**, [BackToTop.tsx:32](../src/components/BackToTop.tsx#L32) | Colour and arrow nudge | Lift and icon drawing |
| Language, theme, menu, hero and contact buttons | Lift or sweep | Icon drawing only (C1) |
| Desktop navigation links | Rolling text | Nothing, already liked |

Give all of them the same press feedback (`:active`, scale 0.97). It is the only button feedback that works on touch screens.

---

## Mobile and tablet performance

Measured on an emulated 390×844 phone with the processor slowed 4×. The emulation still uses a desktop graphics card, so confirm the result on a real phone.

### P1. Light/dark switch freezes the page

- [x] **Asked:** remove the lag, above all when switching themes.

**Cause (measured).** During a switch, `html.theme-transitioning *` animates the colours of **every** element, about 1,240 of them ([index.css:127-133](../src/index.css#L127-L133), triggered in [useTheme.ts:160-182](../src/hooks/useTheme.ts#L160-L182)). Text colour is inherited, so nested elements probably keep restarting each other's animation.

| Version | Frames shown in 0.9 s | Longest freeze |
| :--- | ---: | ---: |
| Current | 2 | 450–867 ms |
| No colour animation | 43–51 | 67–117 ms |
| View Transition cross-fade | 46–50 | 83–133 ms |

**Fix (tried).** Change the theme inside `document.startViewTransition()`. The browser fades between two images of the screen, so the switch still looks smooth at the cost of no animation at all.

- Delete the universal rule. During the switch, use a class that sets `transition: none` on all elements, which is how the last two rows were measured.
- Set the fade to about 240 ms on `::view-transition-old(root)` and `::view-transition-new(root)`.
- Browsers without the API, and visitors with reduced motion, get an instant switch.
- If the button is tapped again mid-fade, call `skipTransition()` on the running one.
- Update the test at [themeAndFavicon.test.ts:198-237](../tests/frontend/themeAndFavicon.test.ts#L198-L237), which expects the old class.

### P2. Everything else

- [x] **Photo:** H1 is also a speed fix. With the processor slowed 4×, decoding took 467 ms for the original and 7 ms for the 864 px version (measured).
- [ ] **Scrolling:** no frame over 50 ms was measured in a full scroll, so the lag felt while scrolling was not reproduced. Apply H1 and P1, then test on a real phone before changing more.
- [ ] **If scrolling still lags,** try these in order:
  1. Animate the skill lists as a group instead of 52 separate pills.
  2. Use a solid header background on phones instead of `backdrop-blur-lg` ([Header.tsx:133](../src/components/Header.tsx#L133)). It made no difference in the emulation, but blur depends on the phone's graphics chip.
  3. Turn off the hero parallax on touch screens.

---

## Also found

These were not requested. Most sit in code the work above already touches.

- [x] The two Double Degree links lack the "opens in a new tab" label that the other external text links have. C2 fixes this.
- [x] `Alt+1…6`, `Home` and `End` always scroll smoothly, even under reduced motion ([useKeyboardNavigation.ts:26,113](../src/hooks/useKeyboardNavigation.ts#L26)). The shared helper in N1 should handle this.
- [x] The 404 page is not translated.
- [x] The translation key `accessibility.scrollProgress` exists in all three languages but nothing uses it. Use it for the progress ring of [BackToTop.tsx](../src/components/BackToTop.tsx) or delete it.
- [x] Technology tags on the project cards are below the 4.5:1 minimum before hovering: 4.18 in the light theme and 4.41 in the dark one (calculated).
- [x] A language chosen by hand is lost when the page is reloaded. It is saved, but the detection never reads it, and then overwrites it with the browser's language. Adding `localStorage` as the first entry of `detection.order` in [index.ts](../src/i18n/index.ts) should fix it. Starting the site currently saves the browser's language as well, so check that visitors who never chose one still follow their browser.
- [x] The sitemap offers `?lang=en`, `?lang=pt` and `?lang=fr` to search engines, but the site ignores them. Add `querystring` to `detection.order` with `lookupQuerystring: 'lang'`, or remove these addresses from [sitemap.xml](../public/sitemap.xml).

## Before finishing

- Run `npm run check` and `npm run build:ci`. Coverage must stay at 95% or more on all four metrics.
- Three tests limit how this can be written:
  - `cursor.test.ts` rejects any `cursor-*` class outside `LanguageSelector.tsx`.
  - `textContrast.test.ts` reads the source line by line. Keep `text-primary` on the same line as `size={` or `aria-hidden`.
  - `i18nLocales.test.ts` requires every new label in English, French and Portuguese.
- Check light and dark themes, all three languages, reduced motion, and widths of 320, 390, 768, 1024 and 1440 px.
- Update the motion descriptions in [Architecture](architecture.md#motion), `.ai_context.md` and `project-resume.txt`. The last two still mention the project-only glow, and `.ai_context.md` the dot-to-arrow cue.
- Delete this file, and the links to it, once every box is ticked.
