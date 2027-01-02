(function () {
  var script = document.currentScript;
  if (!script) return;

  var targetId = script.getAttribute('data-target') || 'robotjobsboard-jobs';
  var host = script.getAttribute('data-host') || 'https://www.robotjobsboard.com';
  var feed = script.getAttribute('data-feed') || 'all';
  var limit = script.getAttribute('data-limit') || '8';
  var campaign = script.getAttribute('data-utm-campaign') || 'club-widget';
  var height = script.getAttribute('data-height') || '420';

  var mount = document.getElementById(targetId);
  if (!mount) return;

  var params = new URLSearchParams({
    feed: feed,
    limit: String(limit),
    utm_campaign: campaign,
  });

  var iframe = document.createElement('iframe');
  iframe.src = host.replace(/\/$/, '') + '/tools/embed/jobs?' + params.toString();
  iframe.title = 'Robotics jobs from Robot Jobs Board';
  iframe.width = '100%';
  iframe.height = height;
  iframe.loading = 'lazy';
  iframe.style.border = '0';
  iframe.style.maxWidth = '420px';
  iframe.style.display = 'block';

  mount.appendChild(iframe);
})();