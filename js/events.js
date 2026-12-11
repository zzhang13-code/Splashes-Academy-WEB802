$(function () {
  const grid = $('#ajaxEvents');
  if (!grid.length) return;
  let events = [];

  function render() {
    const search = String($('#eventSearch').val() || '').toLowerCase();
    const level = $('#eventLevel').val();
    const matches = events.filter((event) => {
      const text = `${event.eventName || event.title || ''} ${event.eventCode || ''} ${event.location || ''}`.toLowerCase();
      return text.includes(search) && (level === 'all' || event.level === level);
    });
    grid.empty();
    if (!matches.length) {
      grid.append($('<p class="col-12">').text('No matching events are available.'));
      return;
    }
    matches.forEach((event) => {
      const card = $('<article class="event-card p-4">');
      if (event.level) card.append($('<span class="pill">').text(event.level));
      card.append($('<h3>').text(event.eventName || event.title || event.eventCode || 'Event'));
      if (event.eventCode) card.append($('<p>').text(`Event code: ${event.eventCode}`));
      if (event.date || event.location) card.append($('<p>').text([event.date ? new Date(event.date).toLocaleDateString() : '', event.location || ''].filter(Boolean).join(' · ')));
      if (event.description) card.append($('<p>').text(event.description));
      card.append($('<a class="btn btn-aqua">').attr('href', `register.html?event=${encodeURIComponent(event._id)}`).text('Request a place'));
      grid.append($('<div class="col-md-6 col-lg-4 mb-4">').append(card));
    });
  }

  $('#eventSearch, #eventLevel').on('input change', render);
  $.ajax({ url: '/api/events', dataType: 'json' })
    .done((result) => { events = result.events; render(); })
    .fail(() => { grid.html('<p class="col-12" role="alert">Events could not be loaded right now.</p>'); });
});
