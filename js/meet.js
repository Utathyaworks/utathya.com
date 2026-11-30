/* meet.js — the "Request a meeting" form in the Contact section.
   There is no server: the form turns the answers into a Google Calendar
   invitation addressed to me (I accept or decline it in my calendar), or
   into a ready-written email. */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('meet-form');
    if (!form) return;
    var to = form.getAttribute('data-to');
    var msg = document.getElementById('meet-msg');
    var date = form.elements.date, time = form.elements.time;

    /* earliest day that can be asked for is tomorrow */
    var t = new Date(); t.setDate(t.getDate() + 1);
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    var min = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    date.min = min;

    function read() {
      if (!form.reportValidity()) return null;
      var start = new Date(date.value + 'T' + time.value);          /* the visitor's own time zone */
      if (isNaN(start) || start < new Date()) { say('Please pick a date and time in the future.'); return null; }
      var mins = +form.elements.length.value;
      return {
        name: form.elements.name.value.trim(),
        from: form.elements.from.value.trim(),
        about: form.elements.about.value.trim(),
        start: start, end: new Date(start.getTime() + mins * 60000), mins: mins
      };
    }
    function say(text) { if (msg) { msg.textContent = text; msg.hidden = !text; } }
    function utc(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    function nice(d) {
      return d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
    }
    function details(r) {
      return 'Meeting request from ' + r.name + (r.from ? ' (' + r.from + ')' : '') + '.\n\nAbout: ' + r.about +
        '\n\nProposed: ' + nice(r.start) + ', ' + r.mins + ' minutes, on Google Meet.';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = read(); if (!r) return;
      var url = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
        '&text=' + encodeURIComponent('Meeting: ' + r.name + ' × Utathya Aich') +
        '&dates=' + utc(r.start) + '/' + utc(r.end) +
        '&details=' + encodeURIComponent(details(r)) +
        '&add=' + encodeURIComponent(to);
      window.open(url, '_blank', 'noopener');
      say('Google Calendar opened in a new tab with the invitation filled in. Press Save there to send it to me.');
    });

    document.getElementById('meet-mail').addEventListener('click', function () {
      var r = read(); if (!r) return;
      location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Meeting request: ' + r.name) +
        '&body=' + encodeURIComponent(details(r) + '\n');
      say('Your email app should open with the request written out.');
    });
  });
})();
