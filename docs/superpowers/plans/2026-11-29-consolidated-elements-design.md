# Consolidated event and time entry points

**Scope approved:** User selected options 2 and 3: bundle Veranstaltungen / Nächste Termine / Heute bei uns; simplify Timer / Countdown. Quiz stays unchanged. The subsequent user request includes these changes in normal release 0.99.24.

**Design:** The add menu offers one Veranstaltungen entry and one Timer / Countdown entry. Search retains old names as aliases. Event settings select upcoming events or today's events using the existing shared event renderer and snapshot. Legacy saved event/nextEvents/today IDs remain readable. A shared time creation form replaces repeated prompt chains and creates correctly timed timer/countdown items, including loop placement for pre/post sections. Existing countdown presets and saved document types remain supported.

**Constraints:** Preserve live state, imported content, saved times, original Screenquiz and protected room notices; no automatic document migration or deleted backend types. Keep church time zone Europe/Berlin for today selection. Use existing localized labels where possible. Normal publication is authorized; do not replace or execute the installed app during verification.
