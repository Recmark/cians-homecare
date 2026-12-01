// The week: tap the times, the page writes the request.
(function () {
  var board = document.getElementById('week');
  if (!board) return;

  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var TIMES = ['morning', 'afternoon', 'evening', 'overnight'];
  var PLURAL = ['mornings', 'afternoons', 'evenings', 'overnights'];
  var EVERY = ['morning', 'afternoon', 'evening', 'night'];
  var EMAIL = 'Info@cianshomecare.com';

  var boxes = [].slice.call(board.querySelectorAll('input[type=checkbox]'));
  var ask = document.getElementById('ask');
  var send = document.getElementById('send');
  var door = document.getElementById('door-home');
  var doorNote = document.getElementById('door-home-note');
  var bar = document.getElementById('bar-pick');
  var said = '';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function box(day, time) {
    return boxes[day * TIMES.length + time];
  }

  function list(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  function dayKey(days) { return days.join(''); }

  function daysPhrase(days) {
    var key = dayKey(days);
    if (key === '0123456') return 'every day';
    if (key === '01234') return 'weekdays';
    if (key === '56') return 'the weekend';
    var names = days.map(function (d) { return days.length > 2 ? SHORT[d] : DAYS[d]; });
    return list(names);
  }

  // Group the times that share the same set of days, then say each group once.
  function sentence() {
    var groups = {};
    var order = [];
    var total = 0;
    TIMES.forEach(function (_, t) {
      var days = [];
      DAYS.forEach(function (_, d) { if (box(d, t).checked) days.push(d); });
      if (!days.length) return;
      total += days.length;
      var key = dayKey(days);
      if (!groups[key]) { groups[key] = { days: days, times: [] }; order.push(key); }
      groups[key].times.push(t);
    });
    if (!total) return 'Tap the times you need someone.';
    if (total === DAYS.length * TIMES.length) return 'Care around the clock, every day.';

    var parts = order.map(function (key) {
      var g = groups[key];
      var all = g.times.length === TIMES.length;
      var k = dayKey(g.days);
      if (all) {
        if (k === '01234') return 'around the clock on weekdays';
        if (k === '56') return 'around the clock at the weekend';
        return 'around the clock on ' + daysPhrase(g.days);
      }
      if (k === '0123456') return 'every ' + list(g.times.map(function (t) { return EVERY[t]; }));
      var when = list(g.times.map(function (t) { return PLURAL[t]; }));
      if (k === '01234') return 'weekday ' + when;
      if (k === '56') return 'weekend ' + when;
      return daysPhrase(g.days) + ' ' + when;
    });
    var s = list(parts) + '.';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function emailBody() {
    var lines = [];
    DAYS.forEach(function (name, d) {
      var picked = TIMES.filter(function (_, t) { return box(d, t).checked; });
      if (picked.length) lines.push(name + ': ' + picked.join(', '));
    });
    var out = ['Hello Cian’s Home Care,', ''];
    if (lines.length) {
      out.push('I’d like to arrange a free care consultation. These are the times we need someone:', '');
      out = out.concat(lines);
    } else {
      out.push('I’d like to arrange a free care consultation.');
    }
    out.push('', 'My name:', 'Best number to reach me:', 'Who the care is for:', '', 'Thank you.');
    return out.join('\n');
  }

  function update() {
    var text = sentence();
    var chosen = boxes.some(function (b) { return b.checked; });
    var href = 'mailto:' + EMAIL +
      '?subject=' + encodeURIComponent('Home care enquiry') +
      '&body=' + encodeURIComponent(emailBody());
    if (text !== said) {
      // Rewrite the request as a fresh line, so the change is seen.
      var line = document.createElement('span');
      line.textContent = text;
      if (said) line.className = 'fresh';
      ask.textContent = '';
      ask.appendChild(line);
      said = text;
    }
    send.href = href;
    // The same request follows the visitor down the page.
    if (door) {
      door.href = href;
      doorNote.textContent = chosen ? 'Send your times: ' + text : 'Arrange a free care consultation';
    }
    if (bar) {
      bar.href = chosen ? href : '#week';
      bar.textContent = chosen ? 'Send my times' : 'Pick your times';
      bar.className = chosen ? 'btn send' : 'btn well';
    }
  }

  // Set a run of slots one after another, so a preset is seen filling in.
  function setMany(targets, value) {
    targets.forEach(function (b, i) {
      if (calm) { b.checked = value; return; }
      setTimeout(function () { b.checked = value; update(); }, i * 38);
    });
    update();
  }

  function toggleLine(targets) {
    var allOn = targets.every(function (b) { return b.checked; });
    setMany(targets, !allOn);
  }

  board.addEventListener('change', update);

  board.addEventListener('click', function (e) {
    var axis = e.target.closest('.axis');
    if (axis) {
      if (axis.dataset.day !== undefined) {
        var d = +axis.dataset.day;
        toggleLine(TIMES.map(function (_, t) { return box(d, t); }));
      } else {
        var t = +axis.dataset.time;
        toggleLine(DAYS.map(function (_, day) { return box(day, t); }));
      }
      return;
    }
    var preset = e.target.closest('[data-preset]');
    if (!preset) return;
    var pick = [];
    switch (preset.dataset.preset) {
      case 'weekday-mornings': [0, 1, 2, 3, 4].forEach(function (d) { pick.push(box(d, 0)); }); break;
      case 'evenings': DAYS.forEach(function (_, d) { pick.push(box(d, 2)); }); break;
      case 'overnights': DAYS.forEach(function (_, d) { pick.push(box(d, 3)); }); break;
      case 'weekends': [5, 6].forEach(function (d) { TIMES.forEach(function (_, t) { pick.push(box(d, t)); }); }); break;
      case 'clear': boxes.forEach(function (b) { b.checked = false; }); update(); return;
    }
    setMany(pick, true);
  });

  update();
})();
