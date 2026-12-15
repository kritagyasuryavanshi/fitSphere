"""S&C second-version content: Build Your Base (gym) and Build Your Base: Home, and the lessons they need."""

WARM = {'item': 'sc-warm-up', 'type': 'time', 'prescription': {'seconds': 360}}
COOL = {'item': 'full-body-cool-down', 'type': 'time', 'prescription': {'seconds': 300}}


def sets(item, n, reps, cue=''):
    return {'item': item, 'type': 'sets', 'prescription': {'sets': n, 'reps': reps}, 'cue': cue}


def rounds(item, n, work, rest, cue=''):
    return {'item': item, 'type': 'rounds', 'prescription': {'rounds': n, 'work_s': work, 'rest_s': rest}, 'cue': cue}


def fault(name, looks, cue, fix):
    return {'name': name, 'looks_like': looks, 'cue': cue, 'fix': fix, 'check_id': None}


SC_CARDS = [
    {
        'slug': 'barbell-bench-press',
        'summary': 'The bench press lowers a barbell to your chest and presses it back up while you lie on a bench. It builds the chest, shoulders and triceps, and is one of the main strength lifts.',
        'steps': [
            'Setup: lie on the bench with your eyes under the bar. Set the safety arms just below chest height.',
            'Feet flat on the floor. Squeeze your shoulder blades together and down.',
            'Grip the bar a little wider than your shoulders, wrists straight over your elbows.',
            'Lift the bar out and hold it over your shoulders with straight arms.',
            'Breathe in and lower the bar to the middle of your chest, elbows at about 45 degrees.',
            'Touch your chest lightly, then press the bar back up over your shoulders. Breathe out at the top.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Shoulder blades pinned.'},
            {'kind': 'cue', 'body': 'Feet drive into the floor.'},
            {'kind': 'cue', 'body': 'Bar over the wrists.'},
            {'kind': 'cue', 'body': 'Touch, then press.'},
            {'kind': 'drill', 'title': 'Pause press', 'body': 'hold the bar still on your chest for 1 second on each rep. Use a lighter load.'},
            {'kind': 'easier', 'body': 'the dumbbell bench press, or the empty bar.'},
            {'kind': 'harder', 'body': 'add the smallest plates you have after each clean session.'},
        ],
        'faults': [
            fault('Elbows flare', 'Your elbows point straight out to the sides as the bar comes down.', 'Elbows in a little.', 'Tuck your elbows to about 45 degrees and lower the bar to the middle of your chest.'),
            fault('Bounce off the chest', 'The bar hits your chest hard and bounces up.', 'Touch, then press.', 'Lower slowly and touch lightly. Try the pause press.'),
            fault('Hips lift', 'Your bottom comes off the bench as you push.', 'Hips stay down.', 'Push through your feet but keep your hips on the bench. Use a lighter load.'),
        ],
        'safety': 'always set the safety arms, or have a spotter. Never bench alone without them. Stop if your shoulders hurt.',
        'dose': [{'label': 'Bench press', 'value': '3 x 5', 'note': 'Rest 2 to 3 min between sets.'}],
        'mistakes': 'Elbows flare. Bounce off the chest. Hips lift.',
    },
    {
        'slug': 'barbell-deadlift',
        'summary': 'The deadlift lifts a barbell from the floor to your hips. It trains your legs, hips and whole back together, and teaches you to lift heavy things safely.',
        'steps': [
            'Setup: the bar over the middle of your feet, feet about hip width apart.',
            'Bend down and grip the bar just outside your legs.',
            'Bend your knees until your shins touch the bar. Keep your back flat.',
            'Breathe in, brace your stomach, and pull the slack out of the bar.',
            'Push the floor away and stand up tall, the bar sliding up your legs.',
            'Lower the bar the same way: hips back first, then bend your knees. Let it settle on the floor before the next rep.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Bar over mid-foot.'},
            {'kind': 'cue', 'body': 'Chest up, back flat.'},
            {'kind': 'cue', 'body': 'Push the floor away.'},
            {'kind': 'cue', 'body': 'Bar stays close.'},
            {'kind': 'drill', 'title': 'Block pull', 'body': 'lift from plates or blocks so the bar starts at knee height. It teaches the top half first.'},
            {'kind': 'easier', 'body': 'a kettlebell deadlift, or the bar raised on blocks.'},
            {'kind': 'harder', 'body': 'add 2.5 kg after each clean session.'},
        ],
        'faults': [
            fault('Rounded back', 'Your lower back bends like a curve as the bar leaves the floor.', 'Chest up, back flat.', 'Use a lighter load. Brace before you pull and keep the bar against your legs.'),
            fault('Hips shoot up', 'Your hips rise first and the bar stays on the floor.', 'Chest and hips rise together.', 'Push with your legs, not your back. Start from blocks.'),
            fault('Bar drifts forward', 'The bar swings away from your shins.', 'Bar stays close.', 'Start with the bar over mid-foot and drag it up your legs.'),
        ],
        'safety': 'learn it light. Never lift with a rounded back. Stop if your back hurts, and ask a coach to check your form.',
        'dose': [{'label': 'Deadlift', 'value': '2 x 5', 'note': 'Rest 2 to 3 min between sets.'}],
        'mistakes': 'Rounded back. Hips shoot up. Bar drifts forward.',
    },
    {
        'slug': 'push-up',
        'summary': 'The push-up lowers your body to the floor and pushes it back up. It builds the chest, shoulders and triceps, and a strong trunk. Start against a wall and move lower as you get stronger.',
        'steps': [
            'Setup: hands on the floor a little wider than your shoulders.',
            'Step your feet back until your body makes a straight line from head to heels.',
            'Squeeze your glutes and brace your stomach.',
            'Bend your elbows and lower your chest to just above the floor, elbows at about 45 degrees.',
            'Push the floor away until your arms are straight.',
            'Keep the straight line for every rep.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Body like a plank.'},
            {'kind': 'cue', 'body': 'Elbows back, not out.'},
            {'kind': 'cue', 'body': 'Chest to the floor first.'},
            {'kind': 'drill', 'title': 'Slow lowering', 'body': 'take 3 seconds to lower. 5 reps.'},
            {'kind': 'easier', 'body': 'hands on a wall, then a table, then a step. Lower the hands as you get stronger.'},
            {'kind': 'harder', 'body': 'feet on a step, or a 3-second lowering on each rep.'},
        ],
        'faults': [
            fault('Hips sag', 'Your stomach drops toward the floor.', 'Squeeze your glutes.', 'Brace your stomach and glutes. Raise your hands on a table until you can hold the line.'),
            fault('Half reps', 'You go down only a little way.', 'Chest to just above the floor.', 'Use a higher surface so you can go all the way down.'),
            fault('Elbows flare', 'Your elbows point straight out to the sides.', 'Elbows back.', 'Turn your hands slightly out and tuck your elbows to about 45 degrees.'),
        ],
        'safety': 'stop if your wrists or shoulders hurt. Make your hands higher to make it easier.',
        'dose': [{'label': 'Push-up', 'value': '3 x 8', 'note': 'Rest 75 s between sets.'}],
        'mistakes': 'Hips sag. Half reps. Elbows flare.',
        'muscles': [['chest', True], ['triceps', False], ['front_shoulders', False], ['abs', False]],
    },
    {
        'slug': 'sc-intervals',
        'new': {'cat': 'sc', 'disc': 'conditioning', 'kind': 'drill', 'title': 'Easy-hard intervals', 'min': 8, 'type': 'conditioning', 'supports': ['round_endurance']},
        'summary': 'Short bursts of fast work, each followed by easy work. Use an exercise bike, a fast walk on a slope, or marching on the spot at home. It builds fitness without long runs.',
        'steps': [
            'Setup: a bike, a treadmill, or a clear space to march.',
            'Start easy for 1 minute.',
            'Go fast for the work time: hard enough that you cannot talk.',
            'Slow down for the easy time until you can talk again.',
            'Repeat for the rounds in your plan.',
            'Finish with 1 minute easy.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Fast part: you cannot talk.'},
            {'kind': 'cue', 'body': 'Easy part: you can talk again.'},
            {'kind': 'cue', 'body': 'Same pace each round.'},
            {'kind': 'drill', 'title': 'Marching', 'body': 'at home, march fast with high knees and pumping arms for the work time, then walk on the spot.'},
            {'kind': 'easier', 'body': 'fewer rounds, or a slower fast part.'},
            {'kind': 'harder', 'body': 'a longer fast part, up to 20 seconds.'},
        ],
        'faults': [
            fault('First round too fast', 'You sprint the first round and cannot finish the rest.', 'Same pace each round.', 'Start at a pace you can repeat in the last round.'),
            fault('No easy part', 'You keep going hard through the rest time.', 'Recover fully.', 'Slow right down until you can talk before the next round.'),
        ],
        'safety': 'stop if you feel dizzy, sick or have chest pain. If you have a heart condition, ask your doctor first.',
        'dose': [{'label': 'Intervals', 'value': '4 to 8 rounds', 'note': '10 to 20 s fast, the rest of each minute easy.'}],
        'mistakes': 'First round too fast. No easy part.',
        'muscles': [['quads', True], ['glutes', False], ['calves', False]],
    },
    {
        'slug': 'suitcase-carry',
        'new': {'cat': 'sc', 'disc': 'core', 'kind': 'exercise', 'title': 'Suitcase carry', 'min': 4, 'type': 'strength', 'supports': ['core_control']},
        'summary': 'You hold one weight at your side and walk, or stand still, without leaning. Your trunk works hard to keep you straight. It builds grip and a strong middle.',
        'steps': [
            'Setup: one dumbbell or kettlebell on the floor beside one foot.',
            'Squat down and pick it up with a flat back.',
            'Stand tall: shoulders level, ribs down.',
            'Walk slowly with short steps, or stand still and hold.',
            'Do not lean toward the weight or away from it.',
            'Put it down with a flat back, then do the other side.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Shoulders level.'},
            {'kind': 'cue', 'body': 'Stand tall.'},
            {'kind': 'cue', 'body': 'Slow steps.'},
            {'kind': 'drill', 'title': 'Suitcase hold', 'body': 'stand still and hold the weight for the time. Good when space is short.'},
            {'kind': 'easier', 'body': 'a lighter weight, or stand still.'},
            {'kind': 'harder', 'body': 'a heavier weight, or a longer time.'},
        ],
        'faults': [
            fault('Leaning', 'You tip toward the weight.', 'Shoulders level.', 'Use a lighter weight and look at yourself in a mirror.'),
            fault('Shrugging', 'The shoulder with the weight rises to your ear.', 'Shoulder down.', 'Let the arm hang long and pull the shoulder down.'),
        ],
        'safety': 'pick the weight up and put it down with a flat back. Stop if your back hurts.',
        'dose': [{'label': 'Suitcase carry', 'value': '2 x 30 s each side', 'note': 'Rest 45 s between sides.'}],
        'mistakes': 'Leaning. Shrugging.',
        'muscles': [['obliques', True], ['abs', False], ['forearms', False], ['upper_back', False]],
    },
]

# Gym intervals per week: rounds, fast seconds (the rest of each minute is easy).
INTERVALS = {1: (4, 10), 2: (5, 10), 3: (6, 15), 4: (6, 15), 5: (6, 20), 6: (7, 20), 7: (8, 20), 8: (8, 20)}


def intervals(w, home=False):
    n, fast = INTERVALS[w]
    how = 'March fast with high knees' if home else 'Bike, fast walk on a slope, or march'
    return rounds('sc-intervals', n, fast, 60 - fast, f'{how}. Fast part: you cannot talk. Easy part: until you can talk again.')


def lift(w, add):
    if w == 1:
        return 'Week 1: learn it light. Stop each set with 3 to 4 reps left.'
    if w == 2:
        return 'Find a weight you could lift 3 or 4 more times. Use it for every set. Rest 2 to 3 min.'
    return f'All reps clean with about 2 left? Add {add} next time. Hard but done: repeat it. Missed twice: drop 10%.'


def gym_plan():
    sessions = []
    for w in range(1, 9):
        main = 2 if w == 1 else 3
        acc = 2 if w == 1 else 3
        row = 'Each arm. 8 to 12 reps. All sets at 12? Use the next dumbbell up.'
        a = [WARM,
             sets('back-squat', main, 5, lift(w, '2.5 kg')),
             sets('barbell-bench-press', main, 5, lift(w, '1 to 2.5 kg')),
             sets('dumbbell-row', acc, 10, row),
             sets('dead-bug', 2, 8, 'Each side. Lower back stays on the floor.'),
             intervals(w), COOL]
        b = [WARM,
             sets('barbell-deadlift', 1 if w == 1 else 2, 5, lift(w, '2.5 kg') + ' Reset at the floor each rep.' if w > 2 else lift(w, '2.5 kg')),
             sets('overhead-press', main, 5, lift(w, '0.5 to 1 kg') if w < 3 else 'All reps clean? Add 0.5 to 1 kg. No small plates: add 1 rep a set up to 8, then add weight and go back to 5.'),
             sets('lat-pulldown', acc, 10, '8 to 12 reps. All sets at 12? Add the next weight.'),
             sets('reverse-lunge', 2, 8, 'Each leg. Bodyweight first; hold dumbbells when 10 reps feel easy.'),
             sets('pallof-press', 2, 10, 'Each side. Do not let the band turn you.'),
             COOL]
        plank = 20 if w <= 2 else 30 if w <= 4 else 40
        c = [WARM,
             sets('back-squat', main, 5, lift(w, '2.5 kg')),
             sets('barbell-bench-press', main, 5, lift(w, '1 to 2.5 kg')),
             sets('romanian-deadlift', 2, 8 if w <= 4 else 10, 'Moderate weight. Flat back, soft knees. Add 2.5 kg when 2 x 10 is easy.'),
             sets('dumbbell-row', 2, 10, row),
             rounds('plank-variations', 2, plank, 45, 'Front plank. Stop when your hips start to sag.'),
             intervals(w), COOL]
        sessions += [{'week': w, 'day': 1, 'title': 'Squat and push', 'items': a},
                     {'week': w, 'day': 3, 'title': 'Hinge and press', 'items': b},
                     {'week': w, 'day': 5, 'title': 'Full body', 'items': c}]
    return {'slug': 'sc-build-your-base', 'category': 'sc', 'title': 'Build Your Base', 'weeks': 8,
            'summary': 'Eight weeks of real strength in a gym, 3 days a week, 45 to 60 minutes. Squat, bench press, deadlift and press with a barbell, adding a little weight each time, plus short intervals for fitness.',
            'sessions': sessions}


# Home: (sets, reps) per week for the main moves. Week 7 goes heavier or harder, so reps drop again.
HOME = {1: (2, 8), 2: (3, 8), 3: (3, 9), 4: (3, 10), 5: (3, 11), 6: (3, 12), 7: (3, 8), 8: (3, 10)}
PUSH = {1: (2, 6), 2: (3, 6), 3: (3, 7), 4: (3, 8), 5: (3, 9), 6: (3, 10), 7: (3, 6), 8: (3, 8)}


def home_cue(w, what):
    if w <= 2:
        return f'Learn it. Stop each set with 3 or 4 reps left. {what}'
    if w <= 6:
        return f'One more rep a set than last week, if every rep is clean. {what}'
    return 'Now go heavier, or slower: take 3 seconds to lower. Build the reps back up.'


def home_plan():
    sessions = []
    for w in range(1, 9):
        n, r = HOME[w]
        pn, pr = PUSH[w]
        push = sets('push-up', pn, pr, 'Wall or table to start. All reps clean? Go a step lower next week.' if w < 7 else 'Lower your hands, or take 3 seconds to lower.')
        bridge = sets('glute-bridge', 2, min(15, 10 + max(0, w - 2)), 'Squeeze at the top. Hold the dumbbell on your hips when 15 is easy.')
        a = [WARM,
             sets('goblet-squat', n, r, home_cue(w, 'No weight yet? Squat to a chair.')),
             push,
             sets('dumbbell-row', n, r, home_cue(w, 'Each arm. Lean on a chair.')),
             bridge,
             sets('dead-bug', 2, 8, 'Each side. Lower back stays on the floor.'),
             intervals(w, home=True), COOL]
        b = [WARM,
             sets('romanian-deadlift', n, r, home_cue(w, 'Hold the dumbbell in both hands. Flat back.')),
             sets('overhead-press', n, max(6, r - 2), home_cue(w, 'One arm at a time, each side. Too heavy? Do push-ups.')),
             sets('reverse-lunge', 2, min(10, 6 + w // 2), 'Each leg. Hold a wall for balance at first.'),
             sets('dumbbell-row', n, r, home_cue(w, 'Each arm.')),
             rounds('suitcase-carry', 4, 20 if w <= 2 else 30 if w <= 5 else 40, 45, 'Two rounds each side. Walk slowly, or stand still and hold.'),
             COOL]
        plank = 20 if w <= 2 else 30 if w <= 4 else 40
        c = [WARM,
             sets('goblet-squat', n, r, home_cue(w, '')),
             sets('reverse-lunge', 2, min(10, 6 + w // 2), 'Each leg.'),
             push,
             sets('dumbbell-row', 2, min(15, r + 2), 'Each arm. A few more reps than on day 1.'),
             bridge,
             rounds('plank-variations', 2, plank, 45, 'Front plank. Stop when your hips start to sag.'),
             intervals(w, home=True), COOL]
        sessions += [{'week': w, 'day': 1, 'title': 'Squat and push', 'items': a},
                     {'week': w, 'day': 3, 'title': 'Hinge and pull', 'items': b},
                     {'week': w, 'day': 5, 'title': 'Full body', 'items': c}]
    for s in sessions:
        for i in s['items']:
            i['cue'] = i.get('cue', '').strip()
    return {'slug': 'sc-build-your-base-home', 'category': 'sc', 'title': 'Build Your Base: Home', 'weeks': 8,
            'summary': 'Eight weeks of strength and fitness at home with one dumbbell or kettlebell, 3 days a week, 30 to 45 minutes. Add a rep each week, then go heavier or slower.',
            'sessions': sessions}


def sc_plans():
    return [gym_plan(), home_plan()]
