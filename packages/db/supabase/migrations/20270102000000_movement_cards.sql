-- Boxing movement cards (docs/plans/boxing-cards.md, M1). Full coaching cards for stance, guard, jab, cross and slip:
-- cues, drills and easier or harder versions in content_notes, and the common faults in content_faults. A fault can
-- name the form-check rule that measures it (check_id), so the form check can quote the card's fix (M3).
-- Nothing in the tables is boxing-specific: gym and S&C cards use them too.

create type public.content_note_kind as enum ('cue', 'drill', 'easier', 'harder');

create table public.content_notes (
  item_id uuid not null references public.content_items (id) on delete cascade,
  kind public.content_note_kind not null,
  position smallint not null check (position between 1 and 10),
  title text check (char_length(btrim(title)) between 1 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 300),
  primary key (item_id, kind, position)
);

create table public.content_faults (
  item_id uuid not null references public.content_items (id) on delete cascade,
  position smallint not null check (position between 1 and 5),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  looks_like text not null check (char_length(btrim(looks_like)) between 1 and 300),
  cue text not null check (char_length(btrim(cue)) between 1 and 160),
  fix text not null check (char_length(btrim(fix)) between 1 and 400),
  check_id text check (check_id ~ '^[a-z]+(-[a-z]+)*\.[a-z_]+$'),
  primary key (item_id, position)
);
create unique index content_faults_check_idx on public.content_faults (item_id, check_id) where check_id is not null;

-- The same rules as the other content tables: everyone reads what they can see of the item, nobody writes directly.
revoke all on public.content_notes, public.content_faults from anon, authenticated;
grant all on public.content_notes, public.content_faults to service_role;
grant select on public.content_notes, public.content_faults to anon, authenticated;
alter table public.content_notes enable row level security;
alter table public.content_faults enable row level security;
-- The subquery runs under the content_items policies, so a card in review stays hidden from the public.
create policy content_notes_select_visible on public.content_notes for select to anon, authenticated
  using (exists (select 1 from public.content_items i where i.id = item_id));
create policy content_faults_select_visible on public.content_faults for select to anon, authenticated
  using (exists (select 1 from public.content_items i where i.id = item_id));

-- The 5 cards replace the samples of the same slug. Each goes to review with no author, and the owner approves it in
-- the review flow (D1: the page then says "Reviewed by FitSphere"). A slug that is no longer a sample is skipped, so
-- a coach's or the owner's work is never overwritten. The prerequisite links stay as they are.
create function public.seed_movement_cards()
returns void
language plpgsql
set search_path = ''
as $fn$
declare
  data jsonb := $cards$[
 {
  "slug": "stance",
  "summary": "Your stance is the base for every punch, every block and every step. A good stance keeps you balanced, lets you push off either foot, and keeps your head out of the line of fire.",
  "mistakes": "Feet in one line. Stance too short or too long. Straight legs. Weight stuck on one foot. Flat rear heel.",
  "safety": "warm up your ankles and hips first. Stop if a knee or ankle hurts. Hold on to a wall if your balance is poor at the start.",
  "dose": [
   {
    "label": "Holds",
    "value": "3 x 30 s",
    "note": "Rest 30 s between holds."
   },
   {
    "label": "Moving",
    "value": "2 x 1 min",
    "note": "Step forward, back and to each side, and keep the same width."
   }
  ],
  "steps": [
   "Setup: stand with your feet about shoulder-width apart. Step your lead foot forward, the left if you are orthodox and the right if you are southpaw.",
   "Turn your whole body about 45 degrees away from the target, so your lead shoulder points at it.",
   "Point your lead toes at the target. Turn your rear foot out to about 45 degrees and lift the rear heel a little.",
   "Keep the feet on two separate lines, like railway tracks, not one behind the other on a tightrope.",
   "Bend your knees a little and keep your weight in the middle, on the balls of both feet.",
   "Tuck your chin, and let your shoulders hang loose."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Railway tracks, not a tightrope."
   },
   {
    "kind": "cue",
    "body": "Soft knees, ready to spring."
   },
   {
    "kind": "cue",
    "body": "Weight on the balls of the feet."
   },
   {
    "kind": "cue",
    "body": "Rear heel up."
   },
   {
    "kind": "cue",
    "body": "Chin down, shoulders loose."
   },
   {
    "kind": "drill",
    "title": "Mirror check",
    "body": "stand side on to a mirror for 30 s. Fix one thing at a time: the feet, then the knees, then the head."
   },
   {
    "kind": "drill",
    "title": "Push test",
    "body": "a partner gives you light pushes from the front, back and side. Hold your stance without stepping."
   },
   {
    "kind": "easier",
    "body": "practise without moving. Hold your stance for 20 s, rest, and repeat."
   },
   {
    "kind": "harder",
    "body": "hold your stance while you step forward, back and to each side, and keep the same width after every step."
   }
  ],
  "faults": [
   {
    "name": "Feet in one line",
    "looks_like": "Your rear foot sits straight behind the lead foot. A light push from the side tips you over.",
    "cue": "Railway tracks.",
    "fix": "Step the rear foot out to about hip width. Check it in a mirror from the front: you see two separate feet.",
    "check_id": null
   },
   {
    "name": "Stance too short or too long",
    "looks_like": "The feet are close together, so you cannot push off. Or they are spread wide, so you cannot step.",
    "cue": "One big step, no more.",
    "fix": "Walk forward, stop and freeze: that is close to your natural length. Aim for about one shoulder width between the feet, front to back.",
    "check_id": "stance.length"
   },
   {
    "name": "Straight legs",
    "looks_like": "Your knees are locked. You bounce on stiff legs and react late.",
    "cue": "Sit 5 cm lower.",
    "fix": "Bend the knees until you feel the thighs work a little. Hold it for 30 s, then move without standing up taller.",
    "check_id": "stance.knees"
   },
   {
    "name": "Weight stuck on one foot",
    "looks_like": "You sit back on the rear leg, or your head sits over the lead knee.",
    "cue": "Nose over the middle.",
    "fix": "Rock gently front to back, then stop in the middle. Your nose should sit between your feet, not over one of them.",
    "check_id": "stance.balance"
   },
   {
    "name": "Flat rear heel",
    "looks_like": "The rear heel stays on the floor, so you cannot drive forward.",
    "cue": "Rear heel up.",
    "fix": "Lift the rear heel the height of a coin. Keep it there while you shadowbox for one round.",
    "check_id": null
   }
  ]
 },
 {
  "slug": "guard",
  "summary": "Your guard protects your head and body between punches. The hands stay up, the elbows cover the ribs, and the chin stays down. A guard you can hold while you are tired matters more than a perfect one you drop.",
  "mistakes": "Hands drop. Elbows flare. Chin up. Hands too far out. Shrugged shoulders.",
  "safety": "keep the shoulders relaxed, so the neck does not stiffen. Stop if your shoulder hurts. Partner drills use light, open-hand taps only.",
  "dose": [
   {
    "label": "Guard hold",
    "value": "3 x 30 s",
    "note": "Rest 30 s between holds."
   }
  ],
  "steps": [
   "Setup: start in your stance, with your lead side forward.",
   "Raise both fists so the gloves touch your cheekbones.",
   "Bring the elbows down and in, in front of your ribs.",
   "Move the lead hand a little forward, about a fist's width from your face. Keep the rear hand against your chin.",
   "Tuck your chin, and look at your partner through your eyebrows, over the top of your gloves.",
   "Breathe out and let your shoulders drop."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Gloves on your cheekbones."
   },
   {
    "kind": "cue",
    "body": "Elbows on your ribs."
   },
   {
    "kind": "cue",
    "body": "Chin down, eyes up."
   },
   {
    "kind": "cue",
    "body": "Lead hand a little forward."
   },
   {
    "kind": "cue",
    "body": "Breathe out, shoulders down."
   },
   {
    "kind": "drill",
    "title": "Guard hold",
    "body": "hold your guard for 30 s in front of a mirror. Rest 30 s and repeat 3 times."
   },
   {
    "kind": "drill",
    "title": "Touch and return",
    "body": "a partner taps your gloves lightly at random. Return to your guard after every touch."
   },
   {
    "kind": "easier",
    "body": "hold the guard without moving, for 15 s at a time."
   },
   {
    "kind": "harder",
    "body": "hold the guard while you move in your stance for a full round, and return it after every punch."
   }
  ],
  "faults": [
   {
    "name": "Hands drop",
    "looks_like": "The gloves sink below your chin, often when you are tired or after a punch.",
    "cue": "Touch your cheek.",
    "fix": "After every punch or step, touch your rear glove to your cheek. Hold light dumbbells or a water bottle in a 30 s guard hold to build the shoulders.",
    "check_id": "guard.hands"
   },
   {
    "name": "Elbows flare",
    "looks_like": "The elbows point out to the sides, so the ribs and body are open.",
    "cue": "Elbows on the ribs.",
    "fix": "Hold a small towel under each arm and keep it there for one round of shadowboxing.",
    "check_id": "guard.elbows"
   },
   {
    "name": "Chin up",
    "looks_like": "The jaw shows above the gloves. You look over your hands, not through your eyebrows.",
    "cue": "Look through your eyebrows.",
    "fix": "Hold a tennis ball between your chin and chest for 30 s, then try to keep the same head position.",
    "check_id": null
   },
   {
    "name": "Hands too far out",
    "looks_like": "The gloves are well out in front of your face. You are slow to block and easy to punch through.",
    "cue": "A fist's width, no more.",
    "fix": "Bring the lead glove back until it is about a fist from your face. The rear glove stays on the chin.",
    "check_id": null
   },
   {
    "name": "Shrugged shoulders",
    "looks_like": "Your shoulders sit up by your ears. Your neck and arms tire fast.",
    "cue": "Breathe out, drop the shoulders.",
    "fix": "Breathe out slowly and let the shoulders fall, while you keep the gloves at the same height.",
    "check_id": null
   }
  ]
 },
 {
  "slug": "jab",
  "summary": "The jab is a straight punch with your lead hand. It is the fastest punch, it measures the distance, and it sets up everything else. A good jab goes out fast and comes back on the same line.",
  "mistakes": "Short jab. Rear hand drops. Jab returns low. Leans past the lead foot. Wind-up before the jab.",
  "safety": "do not lock the elbow at full reach. Wrap your hands and wear gloves for bag work. Start slowly, then add speed.",
  "dose": [
   {
    "label": "Single jabs",
    "value": "3 rounds x 1 min",
    "note": "Rest 1 min between rounds."
   }
  ],
  "steps": [
   "Setup: start in your stance with your guard up.",
   "Push off a little from the rear foot.",
   "Extend the lead hand straight at the target, and turn the fist so the palm faces down as the arm straightens.",
   "Raise the lead shoulder to protect your chin as the arm reaches out.",
   "Keep the rear glove on your cheek the whole time.",
   "Bring the hand straight back to your guard, along the same line, as fast as it went out."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Snap out, snap back."
   },
   {
    "kind": "cue",
    "body": "Turn the fist over."
   },
   {
    "kind": "cue",
    "body": "Shoulder up to the chin."
   },
   {
    "kind": "cue",
    "body": "Rear hand stays home."
   },
   {
    "kind": "cue",
    "body": "Breathe out on the punch."
   },
   {
    "kind": "drill",
    "title": "Touch jab",
    "body": "jab, then touch your lead glove to your cheek, 10 times slowly."
   },
   {
    "kind": "drill",
    "title": "Mirror jab",
    "body": "stand side on to a mirror and throw 3 rounds of single jabs, checking your rear hand each time."
   },
   {
    "kind": "easier",
    "body": "jab at half speed with no bag, and focus only on the straight line out and back."
   },
   {
    "kind": "harder",
    "body": "double jab: two jabs in a row, stepping forward on the second, and back to guard after each."
   }
  ],
  "faults": [
   {
    "name": "Short jab",
    "looks_like": "The arm stays bent at the end of the punch, so it falls short.",
    "cue": "Reach, then snap back.",
    "fix": "Stand a little further from the bag or mirror than usual. Reach the full length of the arm, but do not lock the elbow.",
    "check_id": "jab.reach"
   },
   {
    "name": "Rear hand drops",
    "looks_like": "Your rear glove leaves the cheek while you jab, which opens your face.",
    "cue": "Rear hand stays home.",
    "fix": "Hold a light pad or towel against your cheek with the rear glove while you jab. If it falls, start again.",
    "check_id": "jab.rear_hand"
   },
   {
    "name": "Returns low",
    "looks_like": "After the punch, the hand comes back by your chest instead of to your face.",
    "cue": "Same line out and back.",
    "fix": "Jab slowly, and touch your lead glove to your cheekbone after every jab. Then speed up.",
    "check_id": "jab.return"
   },
   {
    "name": "Leans past the lead foot",
    "looks_like": "Your head goes forward past your lead knee as you punch.",
    "cue": "Nose behind the lead knee.",
    "fix": "Shadowbox side on to a mirror. Your nose should stay behind your lead knee at full reach.",
    "check_id": null
   },
   {
    "name": "Wind-up",
    "looks_like": "Your lead hand or shoulder pulls back before the punch. A partner sees it coming.",
    "cue": "Straight from the guard.",
    "fix": "Throw the jab with no movement first. Film yourself, or ask a partner to say \"now\" when they see the jab start.",
    "check_id": null
   }
  ]
 },
 {
  "slug": "cross",
  "summary": "The cross is a straight punch with your rear hand. It is your strongest straight punch, because the power comes from the rear foot, then the hips, then the shoulder. The lead hand stays home to protect your face.",
  "mistakes": "Arm-only punch. Lead hand drops. Short cross. Flat rear heel. Over-leaning past the lead foot.",
  "safety": "build speed before power. Wrap your hands and wear gloves on the bag. Stop if your shoulder, elbow or wrist hurts.",
  "dose": [
   {
    "label": "Single crosses",
    "value": "3 rounds x 1 min",
    "note": "Rest 1 min between rounds."
   }
  ],
  "steps": [
   "Setup: start in your stance with your guard up.",
   "Turn the rear foot so the heel turns out, as if you are squashing a bug under the ball of the foot.",
   "Turn the rear hip, then the rear shoulder, toward the target.",
   "Extend the rear hand straight at the target, and turn the fist so the palm faces down.",
   "Keep the lead glove on your cheek and your chin behind your lead shoulder.",
   "Bring the hand straight back to the guard and reset your feet."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Squash the bug."
   },
   {
    "kind": "cue",
    "body": "Hip, then shoulder, then fist."
   },
   {
    "kind": "cue",
    "body": "Lead hand stays home."
   },
   {
    "kind": "cue",
    "body": "Out and back on one line."
   },
   {
    "kind": "cue",
    "body": "Chin behind the shoulder."
   },
   {
    "kind": "drill",
    "title": "Turn only",
    "body": "turn the rear foot, hip and shoulder, with the hands in guard, 10 times."
   },
   {
    "kind": "drill",
    "title": "1-2 slow",
    "body": "jab, then cross, at half speed, freezing at the end of each punch to check your balance."
   },
   {
    "kind": "easier",
    "body": "throw the cross at half speed with no bag, and focus on the turn."
   },
   {
    "kind": "harder",
    "body": "throw the 1-2 (jab then cross) on the bag, and reset your stance after every combination."
   }
  ],
  "faults": [
   {
    "name": "Arm-only punch",
    "looks_like": "Your shoulders stay square and only the arm moves, so the punch has no power.",
    "cue": "Hip, then shoulder, then fist.",
    "fix": "Without punching, practise only the turn: the rear foot, the hip and the shoulder, 10 times slowly. Then add the arm.",
    "check_id": "cross.turn"
   },
   {
    "name": "Lead hand drops",
    "looks_like": "Your lead glove leaves the cheek or falls to your chest as the cross goes out.",
    "cue": "Lead hand stays home.",
    "fix": "Hold a light pad against your cheek with the lead glove while you throw the cross.",
    "check_id": "cross.lead_hand"
   },
   {
    "name": "Short cross",
    "looks_like": "The rear arm stays bent at the end of the punch.",
    "cue": "Reach through the target.",
    "fix": "Stand at the distance of your full reach, and aim for a point just behind the target. Do not lock the elbow.",
    "check_id": "cross.reach"
   },
   {
    "name": "Flat rear heel",
    "looks_like": "The rear heel stays on the floor, so the hips cannot turn.",
    "cue": "Squash the bug.",
    "fix": "Let the rear heel turn out as the hip turns. Practise the turn on its own first.",
    "check_id": null
   },
   {
    "name": "Over-leaning",
    "looks_like": "Your head goes past your lead knee and you lose balance after the punch.",
    "cue": "Head over the lead foot.",
    "fix": "Throw the cross slowly and freeze at full reach. Your head should sit over your lead foot, not past it.",
    "check_id": null
   }
  ]
 },
 {
  "slug": "slip",
  "summary": "A slip moves your head just off the line of a punch, so it misses. You stay close enough to punch back at once. A small, quick move is better than a big one.",
  "mistakes": "Bending at the waist. Moving too far. Eyes close or look down. Head-only slip. Staying out after the slip.",
  "safety": "partner drills use slow, light punches only. Never practise slips with full-speed punches without a coach. Wear head guards and gloves for partner work.",
  "dose": [
   {
    "label": "Slips",
    "value": "3 rounds x 1 min",
    "note": "Alternate sides. Rest 1 min between rounds."
   }
  ],
  "steps": [
   "Setup: start in your stance with your guard up.",
   "Bend your knees a little to lower your body.",
   "Turn your shoulders, so your head moves a few centimetres to the side, just off the line of the punch.",
   "Keep your eyes on your partner the whole time.",
   "Keep your guard up while you move.",
   "Come back to the centre at once, ready to punch."
  ],
  "notes": [
   {
    "kind": "cue",
    "body": "Small move, big result."
   },
   {
    "kind": "cue",
    "body": "Bend the knees, not the waist."
   },
   {
    "kind": "cue",
    "body": "Eyes on your partner."
   },
   {
    "kind": "cue",
    "body": "Turn the shoulders."
   },
   {
    "kind": "cue",
    "body": "Come back ready to punch."
   },
   {
    "kind": "drill",
    "title": "String slips",
    "body": "hang a string at head height and slip from side to side under it, 10 each side."
   },
   {
    "kind": "drill",
    "title": "Slow partner jabs",
    "body": "a partner throws slow jabs with an open glove; you slip each one, then jab back."
   },
   {
    "kind": "easier",
    "body": "slip alone in front of a mirror, with no punches coming."
   },
   {
    "kind": "harder",
    "body": "slip a slow jab from a partner, then counter with a cross."
   }
  ],
  "faults": [
   {
    "name": "Bending at the waist",
    "looks_like": "Your head drops forward and down, and you lose sight of your partner.",
    "cue": "Knees, not waist.",
    "fix": "Keep your back straight and drop by bending the knees. Practise in front of a mirror.",
    "check_id": null
   },
   {
    "name": "Moving too far",
    "looks_like": "Your head moves far to the side and your balance goes with it.",
    "cue": "Just off the line.",
    "fix": "Hang a string at head height and slip just enough to clear it, a few centimetres each way.",
    "check_id": null
   },
   {
    "name": "Eyes close or look down",
    "looks_like": "You look at the floor or blink as the punch comes.",
    "cue": "Watch the chest.",
    "fix": "Look at your partner's chest, not the glove. Start with very slow punches.",
    "check_id": null
   },
   {
    "name": "Head-only slip",
    "looks_like": "Only the neck moves, so the neck strains and the move is small and slow.",
    "cue": "Turn the shoulders.",
    "fix": "Turn the shoulders and let the head follow. Your nose should stay over your knee on that side.",
    "check_id": null
   },
   {
    "name": "Staying out",
    "looks_like": "You slip, but you do not come back, so you never counter.",
    "cue": "Slip, then jab.",
    "fix": "After every slip, come back to the centre and throw a jab.",
    "check_id": null
   }
  ]
 }
]$cards$;
  r jsonb;
  item uuid;
begin
  for r in select value from jsonb_array_elements(data) loop
    update public.content_items set
      summary = r->>'summary', mistakes = r->>'mistakes', safety = r->>'safety', dose = r->'dose',
      is_sample = false, status = 'in_review', author_id = null, reviewed_by = null, review_note = null, published_at = null
    where slug = r->>'slug' and is_sample
    returning id into item;
    if item is null then
      raise notice 'movement card % skipped: no sample with that slug', r->>'slug';
      continue;
    end if;
    delete from public.content_steps where item_id = item;
    delete from public.content_notes where item_id = item;
    delete from public.content_faults where item_id = item;
    insert into public.content_steps (item_id, position, body)
      select item, s.n, s.body from jsonb_array_elements_text(r->'steps') with ordinality s(body, n);
    insert into public.content_notes (item_id, kind, position, title, body)
      select item, (n.v->>'kind')::public.content_note_kind, row_number() over (partition by n.v->>'kind' order by n.i), n.v->>'title', n.v->>'body'
      from jsonb_array_elements(r->'notes') with ordinality n(v, i);
    insert into public.content_faults (item_id, position, name, looks_like, cue, fix, check_id)
      select item, f.i, f.v->>'name', f.v->>'looks_like', f.v->>'cue', f.v->>'fix', f.v->>'check_id'
      from jsonb_array_elements(r->'faults') with ordinality f(v, i);
    item := null;
  end loop;
end;
$fn$;
revoke execute on function public.seed_movement_cards() from public, anon, authenticated;

select public.seed_movement_cards();

-- The AI guide also gets each item's coaching text: the cues, one line per fault (looks like, cue, fix), the drills,
-- and the easier and harder versions. The rest is unchanged from 20261210000000_ai_retrieval.sql.
drop function public.retrieve_for_ai(text, int);
create function public.retrieve_for_ai(question text, k int default 5)
returns table (item_id uuid, slug text, title text, kind public.content_kind, category_id text, summary text, steps text, dose jsonb,
  mistakes text, safety text, coaching text, rank real)
language sql
stable
set search_path = ''
as $$
  with words as (
    select array(select w from regexp_split_to_table(lower(left(coalesce(question, ''), 500)), '[^[:alnum:]]+') w where char_length(w) > 1 limit 30) as w
  ),
  lexemes as (
    select coalesce(array(select distinct unnest(tsvector_to_array(to_tsvector('english', array_to_string(w, ' '))))), '{}') as l from words
  ),
  query as (
    select websearch_to_tsquery('english', array_to_string(w, ' or ')) as tq, l from words, lexemes where cardinality(l) > 0
  )
  select i.id, i.slug, i.title, i.kind, d.category_id, i.summary,
    (select string_agg(s.position || '. ' || s.body, E'\n' order by s.position) from public.content_steps s where s.item_id = i.id),
    i.dose, i.mistakes, i.safety,
    coalesce(concat_ws(E'\n',
      'Cues: ' || (select string_agg(n.body, ' ' order by n.position) from public.content_notes n where n.item_id = i.id and n.kind = 'cue'),
      (select string_agg(f.name || '. Looks like: ' || f.looks_like || ' Cue: ' || f.cue || ' Fix: ' || f.fix, E'\n' order by f.position)
        from public.content_faults f where f.item_id = i.id),
      'Drills: ' || (select string_agg(coalesce(n.title || ': ', '') || n.body, ' ' order by n.position) from public.content_notes n where n.item_id = i.id and n.kind = 'drill'),
      'Easier: ' || (select n.body from public.content_notes n where n.item_id = i.id and n.kind = 'easier' order by n.position limit 1),
      'Harder: ' || (select n.body from public.content_notes n where n.item_id = i.id and n.kind = 'harder' order by n.position limit 1)
    ), ''),
    ts_rank_cd(i.search, query.tq) as rank
  from public.content_items i
  join public.disciplines d on d.id = i.discipline_id
  join public.categories c on c.id = d.category_id
  cross join query
  where i.status = 'published' and not i.is_sample and c.is_live and i.search @@ query.tq
    and (select count(*) from unnest(query.l) x where i.search @@ to_tsquery('simple', x)) >= least(2, cardinality(query.l))
  order by rank desc, char_length(i.title), i.id
  limit least(greatest(coalesce(k, 5), 0), 10);
$$;
revoke all on function public.retrieve_for_ai(text, int) from public, anon, authenticated;
grant execute on function public.retrieve_for_ai(text, int) to service_role;
