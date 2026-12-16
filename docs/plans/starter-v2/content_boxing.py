"""Boxing second-version content: Boxing Foundations (6 weeks), and the lessons it needs."""
from content_sc import fault, rounds

WARM = {'item': 'boxing-warm-up', 'type': 'time', 'prescription': {'seconds': 300}, 'cue': ''}
COOL = {'item': 'boxing-cool-down', 'type': 'time', 'prescription': {'seconds': 240}, 'cue': ''}

BOXING_CARDS = [
    {
        'slug': 'rear-uppercut',
        'summary': 'The rear uppercut is a short punch that rises with your rear hand. Its power comes from your legs and a turn of your rear hip, not from dropping the hand to wind up. It is a punch for close range.',
        'steps': [
            'Setup: start in your stance with your guard up.',
            'Bend your knees a little and drop your rear shoulder slightly.',
            'Turn your rear hip and foot forward and push up with your legs.',
            'Let the rear fist rise in a short path, palm facing you, elbow bent at about 90 degrees.',
            'Keep your lead glove on your cheek.',
            'Bring the hand straight back to your guard.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Legs drive, hand rises.'},
            {'kind': 'cue', 'body': 'Do not drop the hand.'},
            {'kind': 'cue', 'body': 'Short path, palm to you.'},
            {'kind': 'cue', 'body': 'Lead hand stays home.'},
            {'kind': 'drill', 'title': 'Dip and drive', 'body': 'bend your knees and drive up with the turn, hand held at the chin. 10 slow reps.'},
            {'kind': 'drill', 'title': 'Jab, uppercut', 'body': 'jab, then rear uppercut, at half speed, 10 times.'},
            {'kind': 'easier', 'body': 'practise at half speed in front of a mirror.'},
            {'kind': 'harder', 'body': 'throw a 1-2, then the rear uppercut.'},
        ],
        'faults': [
            fault('Winding up', 'The hand drops to the hip before the punch.', 'Do not drop the hand.', 'Start every uppercut from the chin. Practise the dip and drive.'),
            fault('Arm only', 'The legs and hips stay still and only the arm moves.', 'Legs drive, hand rises.', 'Bend your knees first, then push up as you turn.'),
            fault('Lead hand drops', 'The other glove falls from your face.', 'Lead hand stays home.', 'Keep the lead glove touching your cheek on every rep.'),
        ],
        'safety': 'in this plan, throw it in the air only. Learn it on a bag or pads with a coach.',
        'dose': [{'label': 'Rear uppercut', 'value': '3 rounds', 'note': 'Slow and clean.'}],
        'mistakes': 'Winding up. Arm only. Lead hand drops.',
    },
    {
        'slug': 'heavy-bag-rhythm',
        'summary': 'Light, steady punches on a heavy bag, from the jab to the combinations you know, with movement between them. It teaches distance and breathing, and builds fitness. Keep the contact light: the bag is for rhythm, not for power.',
        'steps': [
            'Setup: hand wraps and gloves on. Stand in your stance, a jab away from the bag.',
            'Throw light jabs and touch the bag: wrist straight, elbow almost straight but never locked. Breathe out on each punch.',
            'Bring each hand straight back to your guard.',
            'Step around the bag between punches. Do not stand still.',
            'Add the cross and the 1-2. In this plan, hooks and uppercuts stay in the air, never on the bag.',
            'If the bag swings, wait and move. Do not chase it.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Light touch, fast return.'},
            {'kind': 'cue', 'body': 'Breathe out on every punch.'},
            {'kind': 'cue', 'body': 'Punch, then move.'},
            {'kind': 'drill', 'title': 'Jab and circle', 'body': 'jab, take one step round the bag, jab again. 1 round.'},
            {'kind': 'easier', 'body': 'no bag: throw the same punches in the air.'},
            {'kind': 'harder', 'body': 'longer rounds, still light.'},
        ],
        'faults': [
            fault('Pushing', 'The bag swings far after each punch.', 'Snap, do not push.', 'Touch the bag and bring the hand back at once.'),
            fault('Too far away', 'You reach and lean to hit the bag.', 'A jab away.', 'Step in until the jab lands with the elbow almost straight, not locked.'),
            fault('Bent wrist', 'Your wrist folds as the glove lands.', 'Wrist straight.', 'Punch lighter, and land with the knuckles and forearm in one line.'),
            fault('Holding the breath', 'You go red and stop breathing.', 'Breathe out on every punch.', 'Make a short "tss" sound on each punch.'),
        ],
        'safety': 'always wear hand wraps and gloves. Light contact only. Stop if your wrists or knuckles hurt.',
        'dose': [{'label': 'Bag', 'value': '3 rounds', 'note': '60 s rest between rounds.'}],
        'mistakes': 'Pushing. Too far away. Bent wrist. Holding the breath.',
    },
    {
        'slug': 'bag-safety',
        'new': {'cat': 'boxing', 'disc': 'technical', 'kind': 'drill', 'title': 'Hand wraps and bag safety', 'min': 3, 'type': 'technical', 'supports': []},
        'summary': 'How to wrap your hands and set up for bag work, so your wrists and knuckles stay safe. Read it before your first bag round.',
        'steps': [
            'Put the thumb loop on your thumb, the roll on the back of your hand. Keep the wrap flat, never bunched in your palm.',
            'Wrap round your wrist three times, firm but not tight.',
            'Cross the back of your hand and wrap round your knuckles three times, fingers spread.',
            'Go back to the wrist, then pass between each pair of fingers, returning round the back of the hand to the wrist after each pass.',
            'Wrap once round the thumb for support, then finish round the wrist and close the strap. Your fingers must not tingle.',
            'Gloves on, then check the bag hangs still and has space round it.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Wrist straight, wrap firm.'},
            {'kind': 'cue', 'body': 'Fingers spread while you wrap.'},
            {'kind': 'cue', 'body': 'Light contact only.'},
            {'kind': 'drill', 'title': 'Wrap check', 'body': 'make a fist: it should feel solid, and your fingers should keep their colour.'},
            {'kind': 'easier', 'body': 'ask someone at your gym to show you the first time.'},
            {'kind': 'harder', 'body': 'wrap your second hand without help.'},
        ],
        'faults': [
            fault('Too tight', 'Your fingers tingle or go pale.', 'Firm, not tight.', 'Unwrap and wrap again with less pull.'),
            fault('Loose wrist', 'The wrap slides and your wrist bends.', 'Wrist straight.', 'Put more turns round the wrist.'),
        ],
        'safety': 'never hit a bag, wall or hard object with bare hands. No sparring in this plan.',
        'dose': [{'label': 'Wraps', 'value': 'Before every bag round', 'note': 'Both hands.'}],
        'mistakes': 'Too tight. Loose wrist.',
    },
    {
        'slug': 'boxing-circuit',
        'new': {'cat': 'sc', 'disc': 'conditioning', 'kind': 'drill', 'title': 'Boxer\'s body circuit', 'min': 4, 'type': 'conditioning', 'supports': ['core_control']},
        'summary': 'Four one-minute stations for the trunk and legs a boxer needs. Do the work at the start of each minute and rest for the rest of it. Three versions, A, B and C, rotate through the week.',
        'steps': [
            'Setup: a mat and a clear space. Start a 4-minute timer.',
            'At the start of each minute, do that station\'s work.',
            'Rest for the rest of the minute. Stop each station after 40 seconds at most.',
            'Circuit A: dead bug 5 each side, glute bridge 10, dead bug 5 each side, plank 15 to 20 s.',
            'Circuit B: reverse lunge 4 each leg, glute bridge 10, reverse lunge 4 each leg, plank 15 to 20 s.',
            'Circuit C: skip 30 s, push-up 4 to 6, skip 30 s, plank 15 to 20 s.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Clean reps, never to failure.'},
            {'kind': 'cue', 'body': 'At least 20 s rest each minute.'},
            {'kind': 'drill', 'title': 'Slow reps', 'body': 'do every rep at half speed for the whole circuit.'},
            {'kind': 'easier', 'body': 'push-ups with hands on a wall, march in place of skipping, glute bridges in place of lunges.'},
            {'kind': 'harder', 'body': 'a 2-second pause in each rep.'},
        ],
        'faults': [
            fault('Rushing', 'You race the reps and lose form.', 'Clean reps.', 'Slow down. The rest is part of the circuit.'),
            fault('Back arches', 'Your lower back lifts in the dead bug or sags in the plank.', 'Ribs down.', 'Make the move smaller, or stop the plank sooner.'),
        ],
        'safety': 'stop if you feel pain, dizziness or unusual breathlessness.',
        'dose': [{'label': 'Circuit', 'value': '4 min', 'note': 'After the boxing rounds.'}],
        'mistakes': 'Rushing. Back arches.',
        'muscles': [['abs', True], ['glutes', False], ['quads', False], ['chest', False]],
    },
]

# Each session: (title, technical lesson, technical rounds, shadow rounds, application lesson or None for air, application rounds, circuit).
WEEKS = {
    1: [('Your first stance', 'stance', 'stance; guard; reset your stance', 'hold and reset your stance; guard while you move; small steps forward and back', None, 'stance; guard; stance and guard together', 'A'),
        ('Learn to move', 'footwork-basics', 'stance and guard; steps forward and back; side steps', 'forward and back; side to side; all four directions', None, 'move and stop in balance; change direction; free footwork', 'B'),
        ('Your first jab', 'jab', 'guard; jab standing still; jab and back to guard', 'single jabs; jab with a pause; step and jab', None, 'jab and reset; jab and step back; jab only, free', 'C')],
    2: [('Meet the cross', 'cross', 'jab review; the cross; cross and back to guard', 'single jabs; single crosses; jab and cross in turn', None, 'jab; cross; straight punches, all in the air', 'A'),
        ('Your first combination', 'one-two', 'jab review; cross review; slow 1-2', 'jab only; cross only; 1-2', 'heavy-bag-rhythm', 'light jab; light 1-2; 1-2 and reset', 'B'),
        ('Build rhythm', 'one-two', 'stance and footwork; single straight punches; 1-2 and reset', 'jab while moving; 1-2; 1-2 and step back', 'heavy-bag-rhythm', 'light jab; 1-2 with pauses; free straight punches', 'C')],
    3: [('Double jab', 'jab', 'jab review; double jab: two quick jabs; double jab and reset', 'single and double jabs; double jab while moving; double jab, cross', 'heavy-bag-rhythm', 'light double jab; double jab, cross; free straight punches', 'A'),
        ('Move after punching', 'footwork-basics', 'footwork review; step and jab; 1-2 and step away', 'forward and back; jab and side step; 1-2 and move out', 'heavy-bag-rhythm', 'jab and move; 1-2 and move; free movement and straight punches', 'B'),
        ('Learn the parry', 'parry', 'guard review; the parry, in the air; parry and reset', 'parry; parry, then jab; parry, then 1-2', 'heavy-bag-rhythm', 'jab and reset; 1-2 and reset; shadow box with a parry after each punch', 'C')],
    4: [('The lead hook', 'lead-hook', 'stance and guard; lead hook in the air; lead hook and reset', 'lead hook only; jab, lead hook; 1-2, lead hook', 'heavy-bag-rhythm', 'light jab; light 1-2; shadow box with lead hooks, in the air', 'A'),
        ('The rear uppercut', 'rear-uppercut', 'straight punch review; rear uppercut in the air; uppercut and reset', 'rear uppercut only; jab, rear uppercut; straight punches, then an uppercut', 'heavy-bag-rhythm', 'light double jab; light 1-2; shadow box with uppercuts, in the air', 'B'),
        ('Put your punches together', 'shadow-boxing', 'jab and cross; lead hook review; rear uppercut review', '1-2; 1-2, lead hook; any two-punch combination', 'heavy-bag-rhythm', 'jab while moving; 1-2 while moving; mixed shadow boxing', 'C')],
    5: [('Learn to slip', 'slip', 'guard and parry; the slip, slowly; slip and reset', 'small slips with pauses; jab, slip; 1-2, slip', 'heavy-bag-rhythm', 'light jab and reset; 1-2 and reset; shadow box with slips', 'A'),
        ('Learn to pivot', 'pivot', 'footwork review; the pivot; pivot and reset', 'pivot with your guard up; jab, pivot; 1-2, pivot', 'heavy-bag-rhythm', 'light jab and step away; 1-2 and move round; shadow box with pivots', 'B'),
        ('Defend and move', 'shadow-boxing', 'parry review; slip review; pivot review', 'parry, jab; 1-2, slip; combination, pivot', 'heavy-bag-rhythm', 'light straight punches; 1-2 and move round; shadow box with all three defences', 'C')],
    6: [('Combination control', 'shadow-boxing', 'jab and cross; hook and uppercut, in the air; defence', 'straight punches only; mixed combinations; combinations with defence', 'heavy-bag-rhythm', 'jab and double jab; 1-2 and move; free shadow boxing', 'A'),
        ('Boxing rhythm', 'shadow-boxing', 'footwork and guard; jab rhythm; 1-2 rhythm', 'easy steady movement; 4 times: 20 s steady punches, 10 s easy footwork; combination and reset', 'heavy-bag-rhythm', 'light jab rhythm; 1-2 rhythm; free shadow boxing', 'B'),
        ('Your graduation round', 'shadow-boxing', 'stance and footwork; all four punches in the air; defence and movement', 'jab with footwork; mixed combinations; combinations with defence', 'heavy-bag-rhythm', 'controlled jabs; straight combinations; your own round: show all you learned', 'C')],
}
WORK = {1: 60, 2: 60, 3: 90, 4: 90, 5: 120, 6: 120}


def rounds_cue(themes):
    return 'Round ' + '. Round '.join(f'{n}: {t}' for n, t in enumerate(themes.split('; '), 1)) + '.'


def boxing_plan():
    sessions = []
    for w, days in WEEKS.items():
        for day, (title, tech, t_r, s_r, bag, a_r, circuit) in zip((1, 3, 5), days):
            items = [WARM, rounds('skipping', 3, 40, 20, 'No rope? Do the same small bounce without one, or march.')]
            items.append(rounds(tech, 3, WORK[w], 60, rounds_cue(t_r)))
            items.append(rounds('shadow-boxing', 3, WORK[w], 60, rounds_cue(s_r)))
            if bag and (w, day) == (2, 3):
                items.append({'item': 'bag-safety', 'type': 'time', 'prescription': {'seconds': 180}, 'cue': 'Before your first bag round. No bag? Skip this.'})
            app_cue = rounds_cue(a_r)
            if bag:
                app_cue = 'Bag: straight punches only, light, wraps and gloves on. No bag? In the air. ' + app_cue
            items.append(rounds(bag or 'shadow-boxing', 3, WORK[w], 60, app_cue))
            items.append({'item': 'boxing-circuit', 'type': 'time', 'prescription': {'seconds': 240}, 'cue': f'Circuit {circuit}.'})
            items.append(COOL)
            sessions.append({'week': w, 'day': day, 'title': title, 'items': items})
    return {'slug': 'boxing-foundations', 'category': 'boxing', 'title': 'Boxing Foundations', 'weeks': 6,
            'summary': 'Six weeks from your first stance to full shadow-boxing rounds, 3 days a week, 35 to 45 minutes. No kit needed; a bag is optional from week 2. Rounds grow from 1 minute to 2. Form slipping? Shorten the round or repeat the week.',
            'sessions': sessions}


def boxing_plans():
    return [boxing_plan()]
