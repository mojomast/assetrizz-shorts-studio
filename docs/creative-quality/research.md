# Applied creative research

Notes used while implementing Team A Director intelligence. Sources were read on 2026-12-23. This is applied guidance, not a literature review.

## Screenwriting

- Sitcom scenes work as setup / reveal / escalation / payoff. Short scenes can collapse to setup and payoff. See James Cary, [How to Structure Sitcom Scenes](https://www.comedy.co.uk/pro/inside_track/how-to-structure-sitcom-scenes/).
- Start scenes late and end them early. Most sitcom scenes should finish on a joke or a turn. See [How to Finish Your Scene on a Joke](https://thesitutationroom.substack.com/p/how-to-finish-your-scene-on-a-joke).
- Distinct speaking styles matter more than extra jokes. Characters who agree, echo, or explain the punchline flatten the scene.
- Limited animation needs visual storytelling: put physical action in silent beats instead of having a character narrate the walk to the door.
- Runtime changes must keep setups and payoffs. Duration repair should scale timing or request a targeted rewrite, not paste stock filler.

Applied in `writingStagesForDuration`, `detectWritingQualityIssues` and `polishScreenplay`.

## Animation

Disney’s twelve principles remain the performance checklist: squash and stretch, anticipation, staging, pose-to-pose, follow-through and overlapping action, slow in/out, arcs, secondary action, timing, exaggeration, solid drawing, appeal. Sources: Thomas and Johnston, *The Illusion of Life*; [Frank & Ollie physical animation notes](https://www.frankanollie.com/PhysicalAnimation.html); [Disney Animation process](https://disneyanimation.com/process/animation/).

Team A records these as writing/directing constraints (anticipation before a gag, reactions after a line, silent physical beats). Performance implementation belongs to Team B.

## Cinematography

- Establish geography, then cover dialogue with shot/reverse shot.
- Keep the camera on one side of the 180-degree line so eyelines match.
- A requested zoom is real only when framing actually changes. Mentioning “zoom” in a stage direction is partial evidence.
- Avoid cutting after every line, repeating identical frames, or cropping faces.

Sources: [MasterClass 180-degree rule](https://www.masterclass.com/articles/understanding-the-180-degree-rule-in-cinematography), [Adobe shot-reverse shot](https://www.adobe.com/creativecloud/video/production/cinematography/camera-shots-and-angles/reverse-shot.html).

Applied in requirement verification: camera zoom is `satisfied` only when keyframes change zoom.

## DeepSeek / model orchestration

From [DeepSeek JSON Output](https://api-docs.deepseek.com/guides/json_mode), [Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/) and [Thinking Mode](https://api-docs.deepseek.com/guides/thinking_mode):

- JSON mode requires `response_format: {type: json_object}` and the word “json” in the prompt.
- If JSON cannot be parsed, the API may return blank content even when `finish_reason` is `stop`. Treat blank content as a retry, not as a valid empty script.
- `finish_reason: length` means the output was truncated. Complex creative stages need a large `max_tokens` budget.
- Reasoning tokens count toward the completion budget and are reported in `usage.completion_tokens_details.reasoning_tokens`.
- Thinking mode is on by default for current DeepSeek Flash models. Hidden chain-of-thought can consume thousands of tokens before the JSON appears.

Applied in `maxTokensForTask`: classification stays tighter, screenplay and scene direction stay at 32000 for reasoning models, and telemetry records reasoning tokens plus finish reason.

## Visual quality

- Keep character artwork intact; match palette, line weight, floor contact and relative scale.
- Important props and clues must remain visible and not sit under captions.
- Broadcast graphics need readable type and contrast.

## Audio

- Voice stays optional. Do not start paid speech generation.
- Non-speech sound should follow on-screen action: footsteps, doors, kitchen work, machinery, crowd reactions.
- Check exported media for silence, clipping and sync. Loudness work belongs to Team E.

## How this changes Director behavior

1. Extract an editable brief before writing.
2. Write in bounded stages scaled to runtime.
3. Review for originality defects as warnings, then polish without stock filler.
4. Trace each explicit requirement against outline, screenplay, cast, props and camera.
5. If a requirement is lost, apply a bounded correction and re-verify.
