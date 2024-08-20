import { useEffect, useState, useRef, useCallback } from 'react'
import { Card, Pagination, cn, Skeleton, Chip, Button, PaginationItem, PaginationItemType, PaginationCursor } from '@nextui-org/react'
import { useParams, useNavigate, useLoaderData } from 'react-router-dom'
import { CountdownCircleTimer } from 'react-countdown-circle-timer'
import { MarkdownComponents } from './MarkdownComponents.jsx'
import ReactMarkdown from 'react-markdown'
import confetti from 'canvas-confetti'
import Question from '../Question/Question.jsx'
import Placeholder from '../Question/Placeholder.jsx'
import { msToString } from '../../time.js'
import supabase from '../../Supabase.js'
import 'animate.css'
import 'katex/dist/katex.min.css'

export default function Quiz() {
    const { id } = useParams();

    const [data, setData] = useState({});
    const [questions, setQuestions] = useState([]);
    const [current, setCurrent] = useState(1);
    const [message, setMessage] = useState('');
    const [quizTime, setQuizTime] = useState(0);
    const [tabSwitches, setTabSwitches] = useState(0);
    const [scored, setScored] = useState([]);
    const [timeLeft, setTimeLeft] = useState([]);
    const [animation, setAnimation] = useState('');
    const [finished, setFinished] = useState(false);
    const [unfinished, setUnfinished] = useState(0);
    const [started, setStarted] = useState(false);
    const [timer, setTimer] = useState(null);
    const [value, setValue] = useState(-1);
    const [worker, setWorker] = useState(null);
    const navigate = useNavigate();
    const session = useLoaderData();

    useEffect(() => {
        if (!session) {
            navigate('/login?redirect=/quiz/' + id);
        }
    }, [session]);

    useEffect(() => {
        supabase.from('quizzes').select('*').eq('id', id).then(async ({ data, error }) => {
            if (!data?.length) navigate('/quizzes');
            if (error) {
                console.log(error);
                setMessage(`# Error fetching questions!
### Please try again later`);
            } else {
                if (Date.parse(data[0].start_timestamp) > Date.now() || (data[0].end_timestamp?.length && Date.parse(data[0].end_timestamp) < Date.now())) {
                    setMessage('## This quiz is currently not accepting submissions.');
                    return;
                }
                const entry = await supabase.from('entries').select('*').eq('quiz_id', id).eq('user_id', session.user.id);
                if (entry?.data?.length) {
                    setMessage('## You have already attempted this quiz.\n### [👉 Click here to view report 👈](./' + id + '/report)');
                    return;
                }
                setData(data[0]);
                setQuestions(data[0]?.questions);
                setScored(data[0]?.questions.map(() => -1));
                setTimeLeft(data[0]?.questions.map((question) => question.time));
                setUnfinished(data[0]?.questions.length);
                document.title = data[0].name + ' | Jaipuria Quiz';
            }
        });
        //window.supabase = supabase;
    }, [id]);

    useEffect(() => {
        let item = localStorage.getItem(id);
        setQuizTime((parseInt(item || 0)));
    }, [id]);
    
    useEffect(() => {
        setTimer(0);
        return () => setAnimation('');
    }, [current]);

    let lastTime = Date.now();
    
    const tabSwitched = useCallback((isSwitch = true) => {
        setTabSwitches((switches) => {
            if (!data.disallow_switching) return;
            if (Date.now() - lastTime >= 1000) {
                supabase.channel('quizzes').send({
                    type: 'broadcast',
                    event: 'tab-switch',
                    payload: { 
                        quiz_id: id,
                        user_id: session.user.id, 
                        question_id: questions[current - 1].id,
                        switches: switches + (isSwitch ? 1 : 0)
                    },
                });
                //alert("Please don't switch tabs or open other applications while attempting this quiz. Your activity is being recorded.");
            }
            else lastTime = Date.now();
            return switches + 1
        });
    }, [current, questions, id, data])

    const getCurrentData = useCallback((time) => {
        return {
            quiz_id: id,
            user_id: session.user?.id,
            question_id: questions[current - 1]?.id,
            time: time,
        }
    }, [id, questions, current, quizTime]);

    const beforeUnloadListener = useCallback((event) => {
        if (!started || finished) return; // Prevent stale data from being saved
        event?.preventDefault();
        event.returnValue = '';
        setQuizTime((quizTime) => {
            localStorage.setItem(id, quizTime);
            console.log(quizTime);
            return quizTime;
        })
        return '';
    }, [quizTime, id, started, finished]);

    useEffect(() => {
        if (window.Worker) {
            const newWorker = new Worker(new URL('/timerWorker.js', import.meta.url));
            setWorker(newWorker);

            const channel = supabase.channel('quizzes');
            

            newWorker.onmessage = function (e) {
                if (e.data === 'tick') {
                    setQuizTime((quizTime) => {
                        if ((quizTime + 1) % 10 === 0) {
                            channel.send({
                                type: 'broadcast',
                                event: 'pong',
                                payload: getCurrentData(quizTime + 1)
                            });
                        }
                    return quizTime + 1;
                    });
                }
            };

            return () => {
                newWorker.terminate();
            };
        }
    }, []);
    
    useEffect(() => {
        let channel;

        if (worker) {
          if (started) {
            worker.postMessage({ action: 'start' });
          }
          if (finished) {
            worker.postMessage({ action: 'stop' });
          }
        }
        
        if (started) {
            channel = supabase.channel('quizzes');
            channel.subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                        channel.send({
                        type: 'broadcast',
                        event: 'quiz-start',
                        payload: {
                            quiz_id: id,
                            user_id: session.user.id,
                        },
                    });
                }
            });
            channel.on("broadcast", { event: "ping" }, (payload) => {
              channel.send({
                  type: 'broadcast',
                  event: 'pong',
                  payload: getCurrentData()
              });
              tabSwitched(false);
            });
        }

        const visiblityChangeListener = () => {
            if (document.hidden) { 
                tabSwitched();
            }
        }

        //if (started && !finished) addEventListener('blur', tabSwitched);
        if (started && !finished) addEventListener('visibilitychange', visiblityChangeListener);
        if (started && !finished) addEventListener('beforeunload', beforeUnloadListener);

        return () => {
            //removeEventListener('blur', tabSwitched);
            removeEventListener('visibilitychange', visiblityChangeListener);
            removeEventListener('beforeunload', beforeUnloadListener);
            if (worker) worker.postMessage({ action: 'stop' });
        };
    }, [finished, started, worker]);

    useEffect(() => {
        if (finished) {
            localStorage.removeItem(id);
            questions.forEach((question, index) => {
                localStorage.removeItem(`${id}-${question.id}`);
            });
        }
    }, [questions, finished]);

    useEffect(() => {
        if (finished) {
            const data = {
                quiz_id: id,
                user_id: session.user.id,
                data: {
                    time: quizTime,
                    scores: scored,
                    times: timeLeft,
                    questions: questions.map((question) => question.id),
                    score: calculateScore(scored, questions),
                    tabSwitches: tabSwitches,
                },
            }
            supabase.from('entries').insert(data).then(({ data, error }) => {
                if (error) {
                    console.log(error);
                    setMessage(`# Error submitting quiz!
### Please try again later`);
                }
            });
        }
    }, [finished]);

    const calculateFinished = (scored) => {
        let finish = true;
        let unfinished = 0;
        for (let i = 0; i < scored.length; i++) {
            if (scored[i] == -1) {
                unfinished++;
                finish = false;
            }
        }
        setFinished(finish);
        setUnfinished(unfinished);
    };

    const calculateScore = (scored, questions) => {
        let score = 0;
        for (let i = 0; i < scored.length; i++) {
            score += questions[i].scores[scored[i]] ?? 0;
        }
        return score;
    };

    const nextQuestion = useCallback(() => {
        if (finished) {
            setCurrent(questions.length + 1);
            return;
        }

        let next = current;
        for (let i = current; i < questions.length; i++) {
            if (scored[i] == -1) {
                next = i + 1;
                break;
            }
        }
        if (next == current) {
            for (let i = current - 2; i >= 0; i--) {
                if (scored[i] == -1) {
                    next = i + 1;
                    break;
                }
            }
        }
        
        setCurrent(next);
    }, [current, finished, questions, scored, quizTime]);

    const submit = useCallback((index, question, changed = false) => {
        if (!question) question = current;
        if (scored[question - 1] != -1 && !changed) return;
        if (index == null) return;
        if (data.show_answers) {
            if (index < questions[question - 1].scores.length && questions[question - 1].scores[index] > 0) {
                confetti();
                setAnimation('pulse');
            }
            else setAnimation('headShake');
        }
        
        setQuestions((questions) => {
            calculateFinished(scored);
            return questions;
        });
        scored[question - 1] = index;
        calculateFinished(scored);
        setScored(scored);
    }, [questions, current, scored, quizTime]);

    const renderTime = ({ remainingTime }) => {
        return (
            <div className='items-center flex-col'>
                <div className='text-lg text-center font-medium break-words'>{msToString(remainingTime * 1000)}</div>
            </div>
        );
    };

    const onCompleteCallback = useCallback(() => {
        if (data.quiz_time && data.quiz_time - quizTime < 0) {
            for (let i = 0; i < questions.length; i++) {
                submit(questions?.[i]?.options.length, i + 1);
            }
            setFinished(true);
        }
        
        else submit(value != -1 ? value : questions?.[current-1]?.options.length);
        return { shouldRepeat: false }
    }, [questions, current]);

    const preSubmitCallback = useCallback(() => {
        if (!window.confirm(`Are you sure you want to submit this quiz?\nYou currently have ${unfinished} questions left to answer.\nPressing "OK" will submit your answers.`)) return;
        for (let i = 0; i < questions.length; i++) {
            submit(questions?.[i]?.options.length, i + 1);
        }
        setFinished(true);
        setCurrent(questions.length + 1);
    }, [questions, unfinished]);

    const onUpdate = useCallback((val) => {        
        if (!data.quiz_time) {
            setTimer(questions[current - 1].time - val);
        } else {
            setTimer((timer) => timer + 1);
        }
            
        setTimeLeft((timeLeft) => {
            timeLeft[current - 1] = val;
            return timeLeft;
        });
    }, [current, data, current, questions]);

    const valueCallback = (value) => {
        setValue(value);
    }
    
    const timerComponent = 
        <CountdownCircleTimer
            duration={data.quiz_time ? data.quiz_time : questions?.[current - 1]?.time}
            size={85}
            strokeWidth={8}
            initialRemainingTime={data.quiz_time ? (data.quiz_time - quizTime) : (scored[current -1] != -1 ? 0 : timeLeft?.[current - 1])}
            onUpdate={onUpdate}
            isPlaying={scored[current - 1] == -1}
            colors={['#0077ff', '#0077ff', '#ff3300']}
            colorsTime={[(data.quiz_time || questions?.[current - 1]?.time), (data.quiz_time || questions?.[current - 1]?.time)/2, 0]}
            onComplete={onCompleteCallback}
        >
            {renderTime}
        </CountdownCircleTimer>
    
    return (
        <div className='flex min-h-[90vh] justify-center items-center bg-gradient-to-tr from-[#FFB457] to-[#FF705B]'>
            <div>
                <Card classNames={{ base: cn('p-7 mt-7 mx-7 dark:bg-default-100/50', animation.length ? 'animate__animated animate__' + animation : '') }}>
                    <div className='max-w-[1000px] min-w-[40vw]'>
                        {
                            (message.length) ? (
                                <div className='flex justify-center'>
                                    <div className='flex flex-col text-center'><ReactMarkdown children={message} components={MarkdownComponents} /></div>
                                </div>
                            ) : (!questions.length) ? (
                                <Placeholder />
                            ) : (!started) ? (
                                <div className='flex justify-center flex-col content-center flex-wrap gap-6'>
                                    <div className='flex flex-col text-center text-xl font-medium'>Ready to Start Quiz?</div>
                                    <div className='grid grid-cols-2 gap-2'>
                                        <div>Name</div><div> <Chip variant='flat' color='primary' size='md' radius='md'>{data.name}</Chip></div>
                                        <div>Questions</div><div><Chip variant='flat' color='primary' size='md' radius='md'>{questions.length}</Chip></div>
                                    </div>
                                    <div className='flex flex-col justify-center'>
                                        <Button className='block' color='primary' onPress={() => setStarted(true)}>Start</Button>
                                    </div>
                                </div>
                            ) : (current <= questions.length) ? (
                                <Question key={questions[current - 1].id} quizId={id} finished={finished} next={nextQuestion} index={current} submit={submit} timerComponent={timerComponent} {...questions[current - 1]} scored={scored[current - 1]} showAnswers={data.show_answers} quizTime={data.quiz_time} valueCallback={valueCallback} />
                            ) : data.release_scores ? (
                                <>
                                    <div className='flex justify-center flex-col content-center flex-wrap gap-6'>
                                        <div className='flex flex-col text-center text-xl font-medium'>Quiz Finished!</div>
                                        <div className='grid grid-cols-2 gap-2'>
                                            <div>Score</div><div><Chip variant='flat' color='primary' size='md' radius='md'>{calculateScore(scored, questions)}</Chip></div>
                                        </div>
                                        <div className='flex flex-col justify-center'>
                                            <Button className='block' color='primary' onPress={() => navigate('./report')}>View Report</Button>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className='flex justify-center flex-col content-center flex-wrap gap-6'>
                                        <div className='flex flex-col text-center text-xl font-medium'>Quiz Finished!</div>
                                        <div className='grid grid-cols-2 gap-2'>
                                            <div>The results of this quiz have still not been released.</div>
                                        </div>
                                        <div className='flex flex-col justify-center'>
                                            <Button className='block' color='primary' onPress={() => navigate('/')}>Go Back</Button>
                                        </div>
                                    </div>
                                </>
                            )
                        }
                    </div>
                </Card>
                <div className='flex justify-center mt-[1rem] mb-7'>
                    {started &&
                        <Skeleton isLoaded={questions.length} className='rounded-lg flex justify-center'>
                            <Pagination isDisabled={!started} showControls total={Math.max(questions.length, current)} page={current} onChange={setCurrent} />
                            
                            <Button color={'danger'} size='md' radius='sm' onClick={preSubmitCallback}>
                                Submit Quiz
                            </Button>
                        </Skeleton>
                    }
                </div>
            </div>
        </div>
    )
}