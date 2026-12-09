-- New-user path M4: the first 4 nutrition guides, written and published by FitSphere (Claude, owner-delegated).
-- No meal plans and no calorie targets (docs/plans/new-user-path.md, section 4).
do $seed$
declare
  r jsonb;
  item uuid;
begin
  for r in select value from jsonb_array_elements($guides$[
 {
  "slug": "protein-for-training",
  "title": "Protein for training",
  "summary": "Protein helps your muscles repair and adapt after training. Most people who train do well on 1.4 to 2.0 g per kg of body weight a day, spread over 3 to 4 meals. Use the protein calculator to see your range.",
  "steps": [
   "Find your range: multiply your body weight in kg by 1.4 and by 2.0. That is your daily range in grams.",
   "Split it over 3 to 4 meals, about 0.4 g per kg in each one.",
   "Build each meal around a protein food: eggs, dal, paneer, curd, chicken, fish, soya, milk or tofu.",
   "Eat a protein meal or snack within a few hours after training.",
   "Get most of your protein from food. A shake is only a convenience, not a need."
  ],
  "cues": [
   "A range, not one number.",
   "Some protein at every meal.",
   "Food first, shakes second.",
   "Steady every day beats a lot on one day."
  ],
  "mistakes": "Eating most of your protein in one meal. Relying on supplements instead of food. Chasing very high amounts far above 2.0 g per kg. Forgetting protein at breakfast.",
  "safety": "Not medical advice. With kidney disease, diabetes or pregnancy, or a history of eating problems, ask a doctor first. Very high protein is not better, and people with kidney problems need medical advice on protein."
 },
 {
  "slug": "water-and-hydration",
  "title": "Water and hydration",
  "summary": "Losing even 2% of your body weight in sweat lowers how well you train. Drink through the day, drink before you train, and replace what you lose after. Use the water calculator to plan it.",
  "steps": [
   "Through the day: most adults need about 2.0 L (women) to 2.5 L (men) of water a day from food and drink.",
   "About 4 hours before training, drink about 5 to 7 ml per kg of body weight.",
   "On hot days or in long sessions, sip during training.",
   "After training, weigh yourself. Replace about 1.25 to 1.5 L for every kg you lost, over the next few hours.",
   "Check your urine: pale yellow is a good sign."
  ],
  "cues": [
   "Drink before you are thirsty.",
   "Weigh before and after.",
   "Pale yellow is the goal.",
   "Spread it out, never more than 1 L an hour."
  ],
  "mistakes": "Drinking a lot at once just before training. Training hard in the heat with no water. Losing weight in sweat on purpose to make a weight. Drinking far more than you lost.",
  "safety": "Not medical advice. With kidney disease, diabetes or pregnancy, or a history of eating problems, ask a doctor first. Drinking too much water too fast can be dangerous. A loss of 5% of your weight in one session needs medical help if you feel dizzy, confused or unwell."
 },
 {
  "slug": "eating-around-training",
  "title": "Eating around training",
  "summary": "What you eat before and after training changes how you feel in the session and how you recover. Keep it simple: a normal meal a few hours before, a light snack if you are hungry, and a meal with protein and carbohydrate after.",
  "steps": [
   "2 to 4 hours before training, eat a normal meal: rice, roti or oats, with some protein and vegetables.",
   "If you train early or are hungry, have a light snack 30 to 60 minutes before: a banana, a small bowl of curd or toast.",
   "Avoid heavy, oily or very spicy food just before you train.",
   "After training, eat a meal with protein and carbohydrate within a few hours.",
   "On rest days, eat normally. You do not need to eat less because you did not train."
  ],
  "cues": [
   "Real meals first.",
   "Light snack if hungry.",
   "Protein and carbs after.",
   "Rest days are still eating days."
  ],
  "mistakes": "Training on an empty stomach and feeling weak. Eating a large heavy meal right before training. Skipping the meal after training. Cutting food sharply on rest days.",
  "safety": "Not medical advice. With kidney disease, diabetes or pregnancy, or a history of eating problems, ask a doctor first. Do not follow extreme diets or long fasts to train harder."
 },
 {
  "slug": "building-a-plate",
  "title": "Building a plate",
  "summary": "You do not need to count anything to eat well for training. Build each main meal from four parts: protein, carbohydrate, vegetables or fruit, and a little fat. Adjust the portions to your hunger and your training.",
  "steps": [
   "Protein: about a palm-sized portion, or a bowl of dal, curd or paneer.",
   "Carbohydrate: rice, roti, oats, potatoes or millets. More on hard training days.",
   "Vegetables or fruit: fill about half the plate with them.",
   "Fat: a little oil, ghee, nuts or seeds.",
   "Listen to hunger: eat until you are comfortably full, not stuffed."
  ],
  "cues": [
   "Four parts on every plate.",
   "Half the plate plants.",
   "More carbs on hard days.",
   "No counting needed."
  ],
  "mistakes": "Leaving out carbohydrate before hard sessions. Eating no vegetables or fruit. Skipping meals and then eating a lot late at night. Copying an extreme diet from social media.",
  "safety": "Not medical advice. With kidney disease, diabetes or pregnancy, or a history of eating problems, ask a doctor first. FitSphere does not give meal plans or targets. For weight loss, weight gain or a health condition, see a registered dietitian."
 }
]$guides$::jsonb) loop
    if exists (select 1 from public.content_items where slug = r->>'slug') then continue; end if;
    insert into public.content_items (discipline_id, kind, slug, title, summary, level, duration_min, mistakes, safety, is_sample, status, published_at)
    values ((select id from public.disciplines where category_id = 'sc' and slug = 'nutrition'), 'guide', r->>'slug', r->>'title', r->>'summary',
      'beginner', 4, r->>'mistakes', r->>'safety', false, 'published', now())
    returning id into item;
    insert into public.content_steps (item_id, position, body)
      select item, x.n, x.body from jsonb_array_elements_text(r->'steps') with ordinality x(body, n);
    insert into public.content_notes (item_id, kind, position, body)
      select item, 'cue', x.n, x.body from jsonb_array_elements_text(r->'cues') with ordinality x(body, n);
  end loop;
end;
$seed$;
