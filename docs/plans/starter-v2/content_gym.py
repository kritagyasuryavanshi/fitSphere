"""Gym second-version content: Gym Foundations (muscle building), and the lessons it needs."""
from content_sc import COOL, fault, sets

WARM = {'item': 'gym-warm-up', 'type': 'time', 'prescription': {'seconds': 480}}


def card(slug, title, disc, summary, steps, cues, drill, easier, harder, faults, safety, dose, muscles):
    return {
        'slug': slug,
        'new': {'cat': 'gym', 'disc': disc, 'kind': 'exercise', 'title': title, 'min': 5, 'type': 'strength', 'supports': []},
        'summary': summary, 'steps': steps,
        'notes': [{'kind': 'cue', 'body': c} for c in cues] + [
            {'kind': 'drill', 'title': drill[0], 'body': drill[1]}, {'kind': 'easier', 'body': easier}, {'kind': 'harder', 'body': harder}],
        'faults': [fault(*f) for f in faults],
        'safety': safety, 'dose': [dose], 'mistakes': ' '.join(f[0] + '.' for f in faults), 'muscles': muscles,
    }


GYM_CARDS = [
    {
        'slug': 'incline-dumbbell-press',
        'summary': 'You press two dumbbells up from your chest while you lie on a bench set at a low slope. It builds the upper chest and the front of the shoulders.',
        'steps': [
            'Setup: set the bench to a low slope, about 30 degrees. Sit with a dumbbell on each thigh.',
            'Lie back and bring the dumbbells to the sides of your chest as you go.',
            'Feet flat, shoulder blades squeezed together and down.',
            'Press both dumbbells up until your arms are straight over your shoulders.',
            'Lower them slowly to the sides of your upper chest, elbows at about 45 degrees.',
            'After the last rep, bring the dumbbells to your chest, lift your knees to meet them, and rock up to sit.',
        ],
        'notes': [
            {'kind': 'cue', 'body': 'Low slope, not steep.'},
            {'kind': 'cue', 'body': 'Shoulder blades pinned.'},
            {'kind': 'cue', 'body': 'Slow down, strong up.'},
            {'kind': 'drill', 'title': 'Pause press', 'body': 'hold the dumbbells still at the bottom for 1 second on each rep.'},
            {'kind': 'easier', 'body': 'lighter dumbbells, or the flat dumbbell bench press.'},
            {'kind': 'harder', 'body': 'the next dumbbells up, when every set reaches 12 reps.'},
        ],
        'faults': [
            fault('Bench too steep', 'The bench is almost upright and your shoulders do the work.', 'Low slope.', 'Set the bench to about 30 degrees.'),
            fault('Dumbbells crash together', 'The dumbbells bang at the top.', 'Stop just short.', 'Press up and stop with the dumbbells a little apart.'),
            fault('Elbows flare', 'Your elbows point straight out to the sides.', 'Elbows in a little.', 'Tuck your elbows to about 45 degrees.'),
        ],
        'safety': 'choose dumbbells you can control for every rep. Stop if your shoulders hurt.',
        'dose': [{'label': 'Incline press', 'value': '2 to 3 x 8 to 12', 'note': 'Rest 90 s to 2 min between sets.'}],
        'mistakes': 'Bench too steep. Dumbbells crash together. Elbows flare.',
    },
    card('dumbbell-lateral-raise', 'Dumbbell lateral raise', 'shoulders',
         'You raise two light dumbbells out to your sides to shoulder height. It builds the side of the shoulders, which makes them look wider.',
         ['Setup: stand tall with a light dumbbell in each hand at your sides.',
          'Bend your elbows a little and keep them that way.',
          'Raise the dumbbells out to your sides, leading with your elbows.',
          'Stop when your arms are level with your shoulders.',
          'Lower them slowly, taking 2 to 3 seconds.',
          'Do not swing your body to get them up.'],
         ['Lead with the elbows.', 'Stop at shoulder height.', 'Slow down.'],
         ('Seated raise', 'sit on a bench so you cannot swing. 12 reps.'),
         'lighter dumbbells, or one arm at a time holding a post.',
         'more reps, up to 20, before you go heavier.',
         [('Swinging', 'You rock your body to throw the weights up.', 'Body still.', 'Use lighter dumbbells and sit down.'),
          ('Shrugging', 'Your shoulders rise to your ears.', 'Shoulders down.', 'Lower the weight and stop at shoulder height.'),
          ('Too heavy', 'You can only raise them half way.', 'Light and strict.', 'Pick a weight you can raise to shoulder height for 12 reps.')],
         'use light dumbbells. Stop if you feel a pinch in your shoulder.',
         {'label': 'Lateral raise', 'value': '2 x 15', 'note': 'Rest 75 s between sets.'},
         [['side_shoulders', True], ['front_shoulders', False], ['upper_back', False]]),
    card('standing-calf-raise', 'Standing calf raise', 'legs',
         'You rise onto your toes and lower your heels slowly. It builds the calves and strong ankles.',
         ['Setup: stand with the balls of your feet on a step or plate, heels hanging off. Hold a rail for balance.',
          'Stand tall with straight knees.',
          'Lower your heels slowly until you feel a stretch in your calves.',
          'Pause for 1 second at the bottom.',
          'Rise as high as you can onto your toes.',
          'Hold for 1 second at the top, then lower slowly.'],
         ['Full stretch at the bottom.', 'All the way up.', 'Slow and steady.'],
         ('Pause raise', 'hold 2 seconds at the top and 2 at the bottom. 10 reps.'),
         'on the flat floor, both feet.',
         'hold a dumbbell, or do one leg at a time.',
         [('Bouncing', 'You bounce quickly at the bottom.', 'Pause at the bottom.', 'Stop for 1 second in the stretch on every rep.'),
          ('Half reps', 'You move only a little way up and down.', 'Full range.', 'Lower all the way and rise all the way.')],
         'hold a rail so you do not fall. Stop if your Achilles tendon hurts.',
         {'label': 'Calf raise', 'value': '2 x 15', 'note': 'Rest 75 s between sets.'},
         [['calves', True]]),
    card('seated-leg-curl', 'Seated leg curl', 'legs',
         'You bend your knees against a pad on a leg curl machine. It builds the hamstrings at the back of your thighs.',
         ['Setup: sit in the machine with the back of your knees at the edge of the seat. Line up your knees with the machine\'s pivot.',
          'Put the lower pad just above your heels and lock the thigh pad down on your legs.',
          'Hold the handles and sit tall.',
          'Bend your knees to pull the pad down and under you.',
          'Squeeze for 1 second.',
          'Let the pad rise slowly until your legs are almost straight.'],
         ['Knees in line with the pivot.', 'Squeeze at the bottom.', 'Slow on the way back.'],
         ('Slow lowering', 'take 3 seconds to let the pad rise. 10 reps.'),
         'a lighter weight. No machine? Lie face down and curl a light dumbbell held between your feet, or slide your heels in on the floor.',
         'the next weight up, when every set reaches 15 reps.',
         [('Hips lift', 'Your hips rise off the seat as you pull.', 'Hips down.', 'Lock the thigh pad tight and use a lighter weight.'),
          ('Fast return', 'The weight stack slams back.', 'Slow on the way back.', 'Take 2 to 3 seconds to let the pad rise.')],
         'set the machine to fit you before you add weight. Stop if your knees hurt.',
         {'label': 'Leg curl', 'value': '2 x 12', 'note': 'Rest 90 s between sets.'},
         [['hamstrings', True], ['calves', False]]),
    card('cable-triceps-pushdown', 'Cable triceps pushdown', 'arms',
         'You push a cable bar or rope down until your arms are straight, keeping your elbows still. It builds the triceps at the back of your arms.',
         ['Setup: set the pulley high and fix a bar or a rope. Stand close, facing it.',
          'Grip the bar and pull your elbows down to your sides.',
          'Lean forward a little and brace your stomach.',
          'Push the bar down until your arms are straight.',
          'Squeeze for 1 second.',
          'Let the bar rise slowly until your forearms are just above level. Your elbows stay at your sides.'],
         ['Elbows pinned to your sides.', 'Straight arms at the bottom.', 'Slow on the way up.'],
         ('Pause pushdown', 'hold the bottom for 2 seconds on each rep. 10 reps.'),
         'a lighter weight. No cable? Hold one dumbbell overhead in both hands and lower it behind your head.',
         'the next weight up, when every set reaches 15 reps.',
         [('Elbows move', 'Your elbows swing forward and back.', 'Elbows pinned.', 'Use a lighter weight and keep your elbows at your sides.'),
          ('Body leans in', 'You push the weight down with your body weight.', 'Body still.', 'Stand tall with only a small lean.')],
         'stop if your elbows hurt.',
         {'label': 'Pushdown', 'value': '2 x 12', 'note': 'Rest 75 s between sets.'},
         [['triceps', True]]),
]

# (exercise, rest, reps shown, range, small?) per day; sets per phase come from SETS.
A = [('goblet-squat', 8, 12, False), ('dumbbell-bench-press', 8, 12, False), ('dumbbell-row', 8, 12, False),
     ('romanian-deadlift', 8, 12, False), ('dumbbell-lateral-raise', 12, 20, True), ('dumbbell-curl', 10, 15, True)]
B = [('reverse-lunge', 8, 10, False), ('incline-dumbbell-press', 8, 12, False), ('lat-pulldown', 8, 12, False),
     ('seated-leg-curl', 10, 15, True), ('cable-triceps-pushdown', 10, 15, True), ('standing-calf-raise', 12, 20, True)]
C = [('goblet-squat', 8, 12, False), ('dumbbell-bench-press', 8, 12, False), ('dumbbell-row', 8, 12, False),
     ('romanian-deadlift', 8, 12, False), ('dumbbell-lateral-raise', 12, 20, True), ('standing-calf-raise', 12, 20, True)]
# Sets per week for each position in A, B and C: weeks 1-2, 3-4, 5-8 (from the research plan, sections 3.3 to 3.5).
SETS = {
    'A': [(2, 3, 3), (2, 2, 3), (2, 2, 3), (2, 2, 3), (2, 2, 2), (2, 2, 2)],
    'B': [(2, 2, 3), (2, 3, 3), (2, 3, 3), (2, 2, 3), (2, 2, 2), (2, 2, 2)],
    'C': [(2, 2, 3), (2, 2, 3), (2, 2, 3), (2, 3, 3), (2, 2, 2), (2, 2, 2)],
}
# Reps left in the tank per week.
RIR = {1: '4', 2: '3', 3: '3', 4: '2 or 3', 5: '2 or 3', 6: '2', 7: '2', 8: '2'}


NO_MACHINE = {'seated-leg-curl': ' No machine? See the lesson.', 'cable-triceps-pushdown': ' No cable? See the lesson.'}


def cue(w, slug, lo, hi, small, each=''):
    left = '1 or 2' if small and w == 7 else RIR[w]
    if w == 1:
        text = f'Aim for {lo} to {hi} reps{each}. Pick a weight that leaves about {left} more clean reps.'
    else:
        text = f'{lo} to {hi} reps{each}; stop when {left} more clean reps are left. All sets at {hi}? Go heavier, back to {lo}.'
    return text + NO_MACHINE.get(slug, '')


def gym_plan():
    sessions = []
    for w in range(1, 9):
        phase = 0 if w <= 2 else 1 if w <= 4 else 2
        for day, name, title, moves in ((1, 'A', 'Squat, press and row', A), (3, 'B', 'Lunge, press and pull', B), (5, 'C', 'Full body', C)):
            items = [WARM]
            for (slug, lo, hi, small), counts in zip(moves, SETS[name]):
                each = ' each leg' if slug == 'reverse-lunge' else ' each arm' if slug == 'dumbbell-row' else ''
                # The app suggests more weight once every set reaches the prescribed reps, so prescribe the top of the range.
                items.append(sets(slug, counts[phase], hi, cue(w, slug, lo, hi, small, each)))
            items.append(COOL)
            sessions.append({'week': w, 'day': day, 'title': title, 'items': items})
    return {'slug': 'gym-foundations-v2', 'category': 'gym', 'title': 'Gym Foundations', 'weeks': 8,
            'summary': 'Eight weeks to build your first muscle in a gym, 3 full-body days a week, 35 to 55 minutes. Six moves a day, 8 to 20 reps, never to failure. Add reps, then weight, then sets.',
            'sessions': sessions}


def gym_plans():
    return [gym_plan()]
