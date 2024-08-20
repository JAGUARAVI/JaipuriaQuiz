let timerId;

onmessage = function (e) {
  const { action } = e.data;
  if (action === 'start') {
	    timerId = setInterval(() => postMessage('tick'), 1000);
  } else if (action === 'stop') {
	    clearInterval(timerId);
  }
};