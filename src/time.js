export const msToString = (duration) => {
    let seconds = Math.floor((duration / 1000) % 60),
        minutes = Math.floor((duration / (1000 * 60)) % 60),
        hours = Math.floor((duration / (1000 * 60 * 60)) % 24);

    //hours = (hours < 10 && hours > 0) ? '0' + hours : hours;
    //minutes = (minutes < 10) ? '0' + minutes : minutes;
    seconds = (seconds < 10) ? '0' + seconds : seconds;

    if (!minutes && !hours) return seconds + 's';
    if (!hours) return minutes + 'm ' + seconds + 's';
    return hours + 'h ' + minutes + 'm ' + seconds + 's';
}