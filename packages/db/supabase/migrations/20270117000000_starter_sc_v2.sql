-- Starter plans, second version: sc. Built by docs/plans/starter-v2/build.py; do not edit by hand.
-- Decision: docs/memory/decision-starter-plans-v2.md. Research: docs/plans/research/starter-sc-research.md.

-- The retire switch and the seed function, used by every second-version starter plan migration.
-- A retired starter plan leaves the start page and cannot be started; athletes already in it keep it.
alter table public.programs add column retired_at timestamptz;

create or replace function public.starter_ready(program uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with v as (select public.version_in_effect(program, public.india_today()) as id)
  select public.program_is_starter(program)
    and not exists (select 1 from public.programs where id = program and retired_at is not null)
    and exists (
      select 1 from public.session_items si join public.program_sessions s on s.id = si.session_id where s.version_id = (select id from v)
    ) and not exists (
      select 1 from public.session_items si
      join public.program_sessions s on s.id = si.session_id
      join public.content_items i on i.id = si.item_id
      where s.version_id = (select id from v) and (i.status <> 'published' or i.is_sample)
    );
$$;

-- Cards first: a sample of the same slug is replaced, a new slug is added, real work is never overwritten.
-- Then each plan once; changing one later is a new migration that publishes a new version.
create function public.seed_starter(cards jsonb, plans jsonb)
returns void
language plpgsql
set search_path = ''
as $fn$
declare
  plan jsonb;
  r jsonb;
  s jsonb;
  item uuid;
  prog uuid;
  ver uuid;
  sess uuid;
begin
  for r in select value from jsonb_array_elements(cards) loop
    item := null;
    update public.content_items set
      summary = r->>'summary', mistakes = r->>'mistakes', safety = r->>'safety', dose = r->'dose',
      is_sample = false, status = 'published', published_at = now(), author_id = null, reviewed_by = null, review_note = null
    where slug = r->>'slug' and is_sample
    returning id into item;
    if item is null and r ? 'new' and not exists (select 1 from public.content_items where slug = r->>'slug') then
      insert into public.content_items (discipline_id, kind, slug, title, summary, level, duration_min, drill_type, supports, mistakes, safety, dose, is_sample, status, published_at)
      values ((select id from public.disciplines where category_id = r->'new'->>'cat' and slug = r->'new'->>'disc'),
        (r->'new'->>'kind')::public.content_kind, r->>'slug', r->'new'->>'title', r->>'summary', 'beginner', (r->'new'->>'min')::smallint,
        r->'new'->>'type', array(select jsonb_array_elements_text(r->'new'->'supports')), r->>'mistakes', r->>'safety', r->'dose', false, 'published', now())
      returning id into item;
    end if;
    if item is null then
      raise notice 'card % skipped: it is no longer a sample', r->>'slug';
      continue;
    end if;
    delete from public.content_steps where item_id = item;
    delete from public.content_notes where item_id = item;
    delete from public.content_faults where item_id = item;
    insert into public.content_steps (item_id, position, body)
      select item, x.n, x.body from jsonb_array_elements_text(r->'steps') with ordinality x(body, n);
    insert into public.content_notes (item_id, kind, position, title, body)
      select item, (n.v->>'kind')::public.content_note_kind, row_number() over (partition by n.v->>'kind' order by n.i), n.v->>'title', n.v->>'body'
      from jsonb_array_elements(r->'notes') with ordinality n(v, i);
    insert into public.content_faults (item_id, position, name, looks_like, cue, fix, check_id)
      select item, f.i, f.v->>'name', f.v->>'looks_like', f.v->>'cue', f.v->>'fix', f.v->>'check_id'
      from jsonb_array_elements(r->'faults') with ordinality f(v, i);
    if r ? 'muscles' then
      delete from public.content_muscles where item_id = item;
      insert into public.content_muscles (item_id, muscle_id, is_primary)
        select item, m.v->>0, (m.v->>1)::boolean from jsonb_array_elements(r->'muscles') m(v);
    end if;
  end loop;

  for plan in select value from jsonb_array_elements(plans) loop
    if exists (select 1 from public.programs where slug = plan->>'slug') then
      continue;
    end if;
    insert into public.programs (kind, slug, category_id, title, summary, weeks)
    values ('starter', plan->>'slug', plan->>'category', plan->>'title', plan->>'summary', (plan->>'weeks')::smallint)
    returning id into prog;
    insert into public.program_versions (program_id, version, published_at, effective_from, title, summary, weeks)
    values (prog, 1, now(), public.india_today(), plan->>'title', plan->>'summary', (plan->>'weeks')::smallint)
    returning id into ver;
    for s in select value from jsonb_array_elements(plan->'sessions') loop
      insert into public.program_sessions (version_id, week, day, position, title)
      values (ver, (s->>'week')::smallint, (s->>'day')::smallint, 1, s->>'title')
      returning id into sess;
      insert into public.session_items (session_id, position, item_id, type, prescription, cue)
        select sess, i.n, (select id from public.content_items where slug = i.v->>'item'), (i.v->>'type')::public.prescription_type,
          i.v->'prescription', coalesce(i.v->>'cue', '')
        from jsonb_array_elements(s->'items') with ordinality i(v, n);
    end loop;
  end loop;
end;
$fn$;
revoke execute on function public.seed_starter(jsonb, jsonb) from public, anon, authenticated;

select public.seed_starter($cards$[
 {
  "slug": "barbell-bench-press",
  "summary": "The bench press lowers a barbell to your chest and presses it back up while you lie on a bench. It builds the chest, shoulders and triceps, and is one of the main strength lifts.",
  "steps": [
   "Setup: lie on the bench with your eyes under the bar. Set the safety arms just below chest height.",
   "Feet flat on the floor. Squeeze your shoulder blades together and down.",
   "Grip the bar a little wider than your shoulders, wrists straight over your elbows.",
   "Lift the bar out and hold it over your shoulders with straight arms.",
   "Breathe in and lower the bar to the middle of your chest, elbows at about 45 degrees.",
   "Touch your chest lightly, then press the bar back up over your shoulders. Breathe out at the top."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Shoulder blades pinned."
   },
   {
    "kind": "cue",
    "body": "Feet drive into the floor."
   },
   {
    "kind": "cue",
    "body": "Bar over the wrists."
   },
   {
    "kind": "cue",
    "body": "Touch, then press."
   },
   {
    "kind": "drill",
    "title": "Pause press",
    "body": "hold the bar still on your chest for 1 second on each rep. Use a lighter load."
   },
   {
    "kind": "easier",
    "body": "the dumbbell bench press, or the empty bar."
   },
   {
    "kind": "harder",
    "body": "add the smallest plates you have after each clean session."
   }
  ],
  "faults": [
   {
    "name": "Elbows flare",
    "looks_like": "Your elbows point straight out to the sides as the bar comes down.",
    "cue": "Elbows in a little.",
    "fix": "Tuck your elbows to about 45 degrees and lower the bar to the middle of your chest.",
    "check_id": null
   },
   {
    "name": "Bounce off the chest",
    "looks_like": "The bar hits your chest hard and bounces up.",
    "cue": "Touch, then press.",
    "fix": "Lower slowly and touch lightly. Try the pause press.",
    "check_id": null
   },
   {
    "name": "Hips lift",
    "looks_like": "Your bottom comes off the bench as you push.",
    "cue": "Hips stay down.",
    "fix": "Push through your feet but keep your hips on the bench. Use a lighter load.",
    "check_id": null
   }
  ],
  "safety": "always set the safety arms, or have a spotter. Never bench alone without them. Stop if your shoulders hurt.",
  "dose": [
   {
    "label": "Bench press",
    "value": "3 x 5",
    "note": "Rest 2 to 3 min between sets."
   }
  ],
  "mistakes": "Elbows flare. Bounce off the chest. Hips lift."
 },
 {
  "slug": "barbell-deadlift",
  "summary": "The deadlift lifts a barbell from the floor to your hips. It trains your legs, hips and whole back together, and teaches you to lift heavy things safely.",
  "steps": [
   "Setup: the bar over the middle of your feet, feet about hip width apart.",
   "Bend down and grip the bar just outside your legs.",
   "Bend your knees until your shins touch the bar. Keep your back flat.",
   "Breathe in, brace your stomach, and pull the slack out of the bar.",
   "Push the floor away and stand up tall, the bar sliding up your legs.",
   "Lower the bar the same way: hips back first, then bend your knees. Let it settle on the floor before the next rep."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Bar over mid-foot."
   },
   {
    "kind": "cue",
    "body": "Chest up, back flat."
   },
   {
    "kind": "cue",
    "body": "Push the floor away."
   },
   {
    "kind": "cue",
    "body": "Bar stays close."
   },
   {
    "kind": "drill",
    "title": "Block pull",
    "body": "lift from plates or blocks so the bar starts at knee height. It teaches the top half first."
   },
   {
    "kind": "easier",
    "body": "a kettlebell deadlift, or the bar raised on blocks."
   },
   {
    "kind": "harder",
    "body": "add 2.5 kg after each clean session."
   }
  ],
  "faults": [
   {
    "name": "Rounded back",
    "looks_like": "Your lower back bends like a curve as the bar leaves the floor.",
    "cue": "Chest up, back flat.",
    "fix": "Use a lighter load. Brace before you pull and keep the bar against your legs.",
    "check_id": null
   },
   {
    "name": "Hips shoot up",
    "looks_like": "Your hips rise first and the bar stays on the floor.",
    "cue": "Chest and hips rise together.",
    "fix": "Push with your legs, not your back. Start from blocks.",
    "check_id": null
   },
   {
    "name": "Bar drifts forward",
    "looks_like": "The bar swings away from your shins.",
    "cue": "Bar stays close.",
    "fix": "Start with the bar over mid-foot and drag it up your legs.",
    "check_id": null
   }
  ],
  "safety": "learn it light. Never lift with a rounded back. Stop if your back hurts, and ask a coach to check your form.",
  "dose": [
   {
    "label": "Deadlift",
    "value": "2 x 5",
    "note": "Rest 2 to 3 min between sets."
   }
  ],
  "mistakes": "Rounded back. Hips shoot up. Bar drifts forward."
 },
 {
  "slug": "push-up",
  "summary": "The push-up lowers your body to the floor and pushes it back up. It builds the chest, shoulders and triceps, and a strong trunk. Start against a wall and move lower as you get stronger.",
  "steps": [
   "Setup: hands on the floor a little wider than your shoulders.",
   "Step your feet back until your body makes a straight line from head to heels.",
   "Squeeze your glutes and brace your stomach.",
   "Bend your elbows and lower your chest to just above the floor, elbows at about 45 degrees.",
   "Push the floor away until your arms are straight.",
   "Keep the straight line for every rep."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Body like a plank."
   },
   {
    "kind": "cue",
    "body": "Elbows back, not out."
   },
   {
    "kind": "cue",
    "body": "Chest to the floor first."
   },
   {
    "kind": "drill",
    "title": "Slow lowering",
    "body": "take 3 seconds to lower. 5 reps."
   },
   {
    "kind": "easier",
    "body": "hands on a wall, then a table, then a step. Lower the hands as you get stronger."
   },
   {
    "kind": "harder",
    "body": "feet on a step, or a 3-second lowering on each rep."
   }
  ],
  "faults": [
   {
    "name": "Hips sag",
    "looks_like": "Your stomach drops toward the floor.",
    "cue": "Squeeze your glutes.",
    "fix": "Brace your stomach and glutes. Raise your hands on a table until you can hold the line.",
    "check_id": null
   },
   {
    "name": "Half reps",
    "looks_like": "You go down only a little way.",
    "cue": "Chest to just above the floor.",
    "fix": "Use a higher surface so you can go all the way down.",
    "check_id": null
   },
   {
    "name": "Elbows flare",
    "looks_like": "Your elbows point straight out to the sides.",
    "cue": "Elbows back.",
    "fix": "Turn your hands slightly out and tuck your elbows to about 45 degrees.",
    "check_id": null
   }
  ],
  "safety": "stop if your wrists or shoulders hurt. Make your hands higher to make it easier.",
  "dose": [
   {
    "label": "Push-up",
    "value": "3 x 8",
    "note": "Rest 75 s between sets."
   }
  ],
  "mistakes": "Hips sag. Half reps. Elbows flare.",
  "muscles": [
   [
    "chest",
    true
   ],
   [
    "triceps",
    false
   ],
   [
    "front_shoulders",
    false
   ],
   [
    "abs",
    false
   ]
  ]
 },
 {
  "slug": "sc-intervals",
  "new": {
   "cat": "sc",
   "disc": "conditioning",
   "kind": "drill",
   "title": "Easy-hard intervals",
   "min": 8,
   "type": "conditioning",
   "supports": [
    "round_endurance"
   ]
  },
  "summary": "Short bursts of fast work, each followed by easy work. Use an exercise bike, a fast walk on a slope, or marching on the spot at home. It builds fitness without long runs.",
  "steps": [
   "Setup: a bike, a treadmill, or a clear space to march.",
   "Start easy for 1 minute.",
   "Go fast for the work time: hard enough that you cannot talk.",
   "Slow down for the easy time until you can talk again.",
   "Repeat for the rounds in your plan.",
   "Finish with 1 minute easy."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Fast part: you cannot talk."
   },
   {
    "kind": "cue",
    "body": "Easy part: you can talk again."
   },
   {
    "kind": "cue",
    "body": "Same pace each round."
   },
   {
    "kind": "drill",
    "title": "Marching",
    "body": "at home, march fast with high knees and pumping arms for the work time, then walk on the spot."
   },
   {
    "kind": "easier",
    "body": "fewer rounds, or a slower fast part."
   },
   {
    "kind": "harder",
    "body": "a longer fast part, up to 20 seconds."
   }
  ],
  "faults": [
   {
    "name": "First round too fast",
    "looks_like": "You sprint the first round and cannot finish the rest.",
    "cue": "Same pace each round.",
    "fix": "Start at a pace you can repeat in the last round.",
    "check_id": null
   },
   {
    "name": "No easy part",
    "looks_like": "You keep going hard through the rest time.",
    "cue": "Recover fully.",
    "fix": "Slow right down until you can talk before the next round.",
    "check_id": null
   }
  ],
  "safety": "stop if you feel dizzy, sick or have chest pain. If you have a heart condition, ask your doctor first.",
  "dose": [
   {
    "label": "Intervals",
    "value": "4 to 8 rounds",
    "note": "10 to 20 s fast, the rest of each minute easy."
   }
  ],
  "mistakes": "First round too fast. No easy part.",
  "muscles": [
   [
    "quads",
    true
   ],
   [
    "glutes",
    false
   ],
   [
    "calves",
    false
   ]
  ]
 },
 {
  "slug": "suitcase-carry",
  "new": {
   "cat": "sc",
   "disc": "core",
   "kind": "exercise",
   "title": "Suitcase carry",
   "min": 4,
   "type": "strength",
   "supports": [
    "core_control"
   ]
  },
  "summary": "You hold one weight at your side and walk, or stand still, without leaning. Your trunk works hard to keep you straight. It builds grip and a strong middle.",
  "steps": [
   "Setup: one dumbbell or kettlebell on the floor beside one foot.",
   "Squat down and pick it up with a flat back.",
   "Stand tall: shoulders level, ribs down.",
   "Walk slowly with short steps, or stand still and hold.",
   "Do not lean toward the weight or away from it.",
   "Put it down with a flat back, then do the other side."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Shoulders level."
   },
   {
    "kind": "cue",
    "body": "Stand tall."
   },
   {
    "kind": "cue",
    "body": "Slow steps."
   },
   {
    "kind": "drill",
    "title": "Suitcase hold",
    "body": "stand still and hold the weight for the time. Good when space is short."
   },
   {
    "kind": "easier",
    "body": "a lighter weight, or stand still."
   },
   {
    "kind": "harder",
    "body": "a heavier weight, or a longer time."
   }
  ],
  "faults": [
   {
    "name": "Leaning",
    "looks_like": "You tip toward the weight.",
    "cue": "Shoulders level.",
    "fix": "Use a lighter weight and look at yourself in a mirror.",
    "check_id": null
   },
   {
    "name": "Shrugging",
    "looks_like": "The shoulder with the weight rises to your ear.",
    "cue": "Shoulder down.",
    "fix": "Let the arm hang long and pull the shoulder down.",
    "check_id": null
   }
  ],
  "safety": "pick the weight up and put it down with a flat back. Stop if your back hurts.",
  "dose": [
   {
    "label": "Suitcase carry",
    "value": "2 x 30 s each side",
    "note": "Rest 45 s between sides."
   }
  ],
  "mistakes": "Leaning. Shrugging.",
  "muscles": [
   [
    "obliques",
    true
   ],
   [
    "abs",
    false
   ],
   [
    "forearms",
    false
   ],
   [
    "upper_back",
    false
   ]
  ]
 }
]$cards$::jsonb,
  $plan$[
 {
  "slug": "sc-build-your-base",
  "category": "sc",
  "title": "Build Your Base",
  "weeks": 8,
  "summary": "Eight weeks of real strength in a gym, 3 days a week, 45 to 60 minutes. Squat, bench press, deadlift and press with a barbell, adding a little weight each time, plus short intervals for fitness.",
  "sessions": [
   {
    "week": 1,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "Week 1: learn it light. Stop each set with 3 to 4 reps left."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "Week 1: learn it light. Stop each set with 3 to 4 reps left."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 1,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 1,
       "reps": 5
      },
      "cue": "Week 1: learn it light. Stop each set with 3 to 4 reps left."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "Week 1: learn it light. Stop each set with 3 to 4 reps left."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 1,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "Week 1: learn it light. Stop each set with 3 to 4 reps left."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "Week 1: learn it light. Stop each set with 3 to 4 reps left."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 20,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 2,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "Find a weight you could lift 3 or 4 more times. Use it for every set. Rest 2 to 3 min."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "Find a weight you could lift 3 or 4 more times. Use it for every set. Rest 2 to 3 min."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 5,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 2,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "Find a weight you could lift 3 or 4 more times. Use it for every set. Rest 2 to 3 min."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "Find a weight you could lift 3 or 4 more times. Use it for every set. Rest 2 to 3 min."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 2,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "Find a weight you could lift 3 or 4 more times. Use it for every set. Rest 2 to 3 min."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "Find a weight you could lift 3 or 4 more times. Use it for every set. Rest 2 to 3 min."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 20,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 5,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 3,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 3,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%. Reset at the floor each rep."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean? Add 0.5 to 1 kg. No small plates: add 1 rep a set up to 8, then add weight and go back to 5."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 3,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 30,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 4,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 4,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%. Reset at the floor each rep."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean? Add 0.5 to 1 kg. No small plates: add 1 rep a set up to 8, then add weight and go back to 5."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 4,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 30,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 5,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 5,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%. Reset at the floor each rep."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean? Add 0.5 to 1 kg. No small plates: add 1 rep a set up to 8, then add weight and go back to 5."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 5,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 6,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 7,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 6,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%. Reset at the floor each rep."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean? Add 0.5 to 1 kg. No small plates: add 1 rep a set up to 8, then add weight and go back to 5."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 6,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 7,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 7,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 7,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%. Reset at the floor each rep."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean? Add 0.5 to 1 kg. No small plates: add 1 rep a set up to 8, then add weight and go back to 5."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 7,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 8,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 8,
    "day": 3,
    "title": "Hinge and press",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "barbell-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%. Reset at the floor each rep."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean? Add 0.5 to 1 kg. No small plates: add 1 rep a set up to 8, then add weight and go back to 5."
     },
     {
      "item": "lat-pulldown",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "8 to 12 reps. All sets at 12? Add the next weight."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy."
     },
     {
      "item": "pallof-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each side. Do not let the band turn you."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 8,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "back-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "barbell-bench-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 5
      },
      "cue": "All reps clean with about 2 left? Add 1 to 2.5 kg next time. Hard but done: repeat it. Missed twice: drop 10%."
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "Bike, fast walk on a slope, or march. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   }
  ]
 },
 {
  "slug": "sc-build-your-base-home",
  "category": "sc",
  "title": "Build Your Base: Home",
  "weeks": 8,
  "summary": "Eight weeks of strength and fitness at home with one dumbbell or kettlebell, 3 days a week, 30 to 45 minutes. Add a rep each week, then go heavier or slower.",
  "sessions": [
   {
    "week": 1,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. No weight yet? Squat to a chair."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 6
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. Each arm. Lean on a chair."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 1,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. Hold the dumbbell in both hands. Flat back."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 6
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. One arm at a time, each side. Too heavy? Do push-ups."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 6
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. Each arm."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 20,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 1,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 6
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 6
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 20,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 2,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. No weight yet? Squat to a chair."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 6
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. Each arm. Lean on a chair."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 5,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 2,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. Hold the dumbbell in both hands. Flat back."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 6
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. One arm at a time, each side. Too heavy? Do push-ups."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 7
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left. Each arm."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 20,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 2,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Learn it. Stop each set with 3 or 4 reps left."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 7
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 6
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 20,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 5,
       "work_s": 10,
       "rest_s": 50
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 3,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "One more rep a set than last week, if every rep is clean. No weight yet? Squat to a chair."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 7
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm. Lean on a chair."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 11
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 3,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "One more rep a set than last week, if every rep is clean. Hold the dumbbell in both hands. Flat back."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 7
      },
      "cue": "One more rep a set than last week, if every rep is clean. One arm at a time, each side. Too heavy? Do push-ups."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 7
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 30,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 3,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "One more rep a set than last week, if every rep is clean."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 7
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 7
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 11
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 11
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 30,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 4,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "One more rep a set than last week, if every rep is clean. No weight yet? Squat to a chair."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm. Lean on a chair."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 4,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "One more rep a set than last week, if every rep is clean. Hold the dumbbell in both hands. Flat back."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "One more rep a set than last week, if every rep is clean. One arm at a time, each side. Too heavy? Do push-ups."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 30,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 4,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "One more rep a set than last week, if every rep is clean."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 30,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 15,
       "rest_s": 45
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 5,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 11
      },
      "cue": "One more rep a set than last week, if every rep is clean. No weight yet? Squat to a chair."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 11
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm. Lean on a chair."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 13
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 5,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 11
      },
      "cue": "One more rep a set than last week, if every rep is clean. Hold the dumbbell in both hands. Flat back."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "One more rep a set than last week, if every rep is clean. One arm at a time, each side. Too heavy? Do push-ups."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 11
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 30,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 5,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 11
      },
      "cue": "One more rep a set than last week, if every rep is clean."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 9
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 13
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 13
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 6,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 6,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "One more rep a set than last week, if every rep is clean. No weight yet? Squat to a chair."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm. Lean on a chair."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 14
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 7,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 6,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "One more rep a set than last week, if every rep is clean. Hold the dumbbell in both hands. Flat back."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "One more rep a set than last week, if every rep is clean. One arm at a time, each side. Too heavy? Do push-ups."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 9
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "One more rep a set than last week, if every rep is clean. Each arm."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 6,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 12
      },
      "cue": "One more rep a set than last week, if every rep is clean."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 9
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Wall or table to start. All reps clean? Go a step lower next week."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 14
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 14
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 7,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 7,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 6
      },
      "cue": "Lower your hands, or take 3 seconds to lower."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 7,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 6
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 9
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 7,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 9
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 6
      },
      "cue": "Lower your hands, or take 3 seconds to lower."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 8,
    "day": 1,
    "title": "Squat and push",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Lower your hands, or take 3 seconds to lower."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "dead-bug",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 8
      },
      "cue": "Each side. Lower back stays on the floor."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 8,
    "day": 3,
    "title": "Hinge and pull",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "romanian-deadlift",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "overhead-press",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each leg. Hold a wall for balance at first."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "suitcase-carry",
      "type": "rounds",
      "prescription": {
       "rounds": 4,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Two rounds each side. Walk slowly, or stand still and hold."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   },
   {
    "week": 8,
    "day": 5,
    "title": "Full body",
    "items": [
     {
      "item": "sc-warm-up",
      "type": "time",
      "prescription": {
       "seconds": 360
      },
      "cue": ""
     },
     {
      "item": "goblet-squat",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 10
      },
      "cue": "Now go heavier, or slower: take 3 seconds to lower. Build the reps back up."
     },
     {
      "item": "reverse-lunge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 10
      },
      "cue": "Each leg."
     },
     {
      "item": "push-up",
      "type": "sets",
      "prescription": {
       "sets": 3,
       "reps": 8
      },
      "cue": "Lower your hands, or take 3 seconds to lower."
     },
     {
      "item": "dumbbell-row",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 12
      },
      "cue": "Each arm. A few more reps than on day 1."
     },
     {
      "item": "glute-bridge",
      "type": "sets",
      "prescription": {
       "sets": 2,
       "reps": 15
      },
      "cue": "Squeeze at the top. Hold the dumbbell on your hips when 15 is easy."
     },
     {
      "item": "plank-variations",
      "type": "rounds",
      "prescription": {
       "rounds": 2,
       "work_s": 40,
       "rest_s": 45
      },
      "cue": "Front plank. Stop when your hips start to sag."
     },
     {
      "item": "sc-intervals",
      "type": "rounds",
      "prescription": {
       "rounds": 8,
       "work_s": 20,
       "rest_s": 40
      },
      "cue": "March fast with high knees. Fast part: you cannot talk. Easy part: until you can talk again."
     },
     {
      "item": "full-body-cool-down",
      "type": "time",
      "prescription": {
       "seconds": 300
      },
      "cue": ""
     }
    ]
   }
  ]
 }
]$plan$::jsonb);

-- The plans these replace: new athletes get the new ones; athletes already in an old one keep it.
update public.programs set retired_at = now() where kind = 'starter' and retired_at is null and slug in ('sc-athletic-base');
