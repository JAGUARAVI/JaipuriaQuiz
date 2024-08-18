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
import 'animate.css'
import 'katex/dist/katex.min.css'

export default function QuizPreview({ data: quizData, onSelectedUpdate, current: currentQuestion }) {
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
    const [started, setStarted] = useState(false);
    const [timer, setTimer] = useState(null);
    const [value, setValue] = useState(-1);

    const navigate = useNavigate();

    const session = useLoaderData();

    useEffect(() => {
        if (!session) {
            navigate('/login?redirect=/quiz/' + id);
        }
    }, [session]);

    useEffect(() => {
        setData(quizData);
        setQuestions(quizData?.questions);
        setScored(quizData?.questions?.map(() => -1));
        setTimeLeft(quizData?.questions?.map((question) => question.time));
    }, [quizData]);

    useEffect(() => {
        setTimer(0);
        if (started) onSelectedUpdate(current - 1);
        else onSelectedUpdate(-1);
        return () => setAnimation('');
    }, [current, started, onSelectedUpdate]);

    useEffect(() => {
        let timerObj;
        if (started) timerObj = setInterval(() => setQuizTime((quizTime) => quizTime + 1), 1000);

        const beforeUnloadListener = (event) => {
            event.preventDefault();
            return (event.returnValue = '');
        };
        if (started && !finished) addEventListener('beforeunload', beforeUnloadListener);

        return () => {
            if (started && !finished) removeEventListener('beforeunload', beforeUnloadListener);
            if (started && finished) clearInterval(timerObj);
        };
    }, [finished, started]);

    useEffect(() => {
        if (finished) questions.forEach((question, index) => {
            localStorage.removeItem(`$fakeId-${question.id}`);
        });
    }, [questions, finished]);

    const calculateFinished = (scored) => {
        let finish = true;
        for (let i = 0; i < scored.length; i++) {
            if (scored[i] == -1) {
                finish = false;
                break;
            }
        }
        setFinished(finish);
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

    const submit = useCallback((index) => {
        const time = timer;
        if (index == null) return;
        if (data.show_answers) {
            if (index < questions[current - 1].scores.length && questions[current - 1].scores[index] > 0) {
                confetti();
                setAnimation('pulse');
            }
            else setAnimation('headShake');
        }

        setTimeLeft((timeLeft) => {
            timeLeft[current - 1] = time;
            return timeLeft;
        });

        setQuestions((questions) => {
            calculateFinished(scored);
            return questions;
        });
        scored[current - 1] = index;
        calculateFinished(scored);
        setScored(scored);
    }, [questions, current, scored, quizTime]);

    const renderTime = ({ remainingTime }) => {
        return (
            <div className='items-center flex-col'>
                <div className='text-lg font-medium'>{msToString(remainingTime * 1000)}</div>
            </div>
        );
    };

    const onCompleteCallback = useCallback(() => {
        if (data.quiz_time && data.quiz_time - quizTime < 0) {
            for (let i = 0; i < questions.length; i++) {
                submit(questions?.[i]?.options.length);
            }
            setFinished(true);
        }

        else submit(value ?? questions?.[current-1]?.options.length);
        return { shouldRepeat: false }
    }, [questions, current]);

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
            duration={data.quiz_time || questions?.[current - 1]?.time}
            size={80}
            strokeWidth={8}
            initialRemainingTime={(data.quiz_time - quizTime) || ((scored[current -1] != -1) ? 0 : (timeLeft?.[current - 1] || questions?.[current - 1]?.time))}
            onUpdate={onUpdate}
            isPlaying={scored[current - 1] == -1}
            colors={['#0077ff', '#0077ff', '#ff3300']}
            colorsTime={[(data.quiz_time || questions?.[current - 1]?.time), (data.quiz_time || questions?.[current - 1]?.time)/2, 0]}
            onComplete={onCompleteCallback}
        >
            {renderTime}
        </CountdownCircleTimer>

    return (
        <div className='flex justify-center items-center bg-gradient-to-tr from-[#FFB457] to-[#FF705B]'>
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
                                            <Question key={questions[current - 1].id} storeInLocalStorage={false} quizId={'fakeId'} finished={finished} next={nextQuestion} index={current} submit={submit} timerComponent={timerComponent} {...questions[current - 1]} scored={scored[current - 1]} showAnswers={data.show_answers} quizTime={data.quiz_time} valueCallback={valueCallback} />
                            ) : (
                                <>
                                    <div className='flex justify-center flex-col content-center flex-wrap gap-6'>
                                        <div className='flex flex-col text-center text-xl font-medium'>Quiz Finished!</div>
                                        <div className='grid grid-cols-2 gap-2'>
                                            <div>Score</div><div><Chip variant='flat' color='primary' size='md' radius='md'>{calculateScore(scored, questions)}</Chip></div>
                                        </div>
                                        <div className='flex flex-col justify-center'>
                                            <Button className='block' color='primary'>View Report</Button>
                                        </div>
                                    </div>
                                </>
                            )
                        }
                    </div>
                </Card>
                <div className='flex justify-center mt-[1rem] mb-7'>
                    {started &&
                        <Skeleton isLoaded={questions.length} className='rounded-lg'>
                            <Pagination isDisabled={!started} showControls total={Math.max(questions.length, current)} page={current} onChange={setCurrent} />
                        </Skeleton>
                    }
                </div>
            </div>
        </div>
    )
}