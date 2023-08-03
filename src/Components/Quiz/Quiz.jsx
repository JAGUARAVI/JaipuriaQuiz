import { useEffect, useState, useRef, useCallback } from 'react'
import { Card, Pagination, cn, Skeleton, Chip, Button, PaginationItem, PaginationItemType, PaginationCursor } from '@nextui-org/react'
import { useParams, useNavigate, useLoaderData } from 'react-router-dom'
import { MarkdownComponents } from './MarkdownComponents.jsx'
import ReactMarkdown from 'react-markdown'
import confetti from 'canvas-confetti'
import Question from '../Question/Question.jsx'
import Placeholder from '../Question/Placeholder.jsx'
import supabase from '../../Supabase.js'
import 'animate.css'

export default function Quiz() {
    const { id } = useParams();

    const questionRef = useRef();

    const [data, setData] = useState({});
    const [questions, setQuestions] = useState([]);
    const [current, setCurrent] = useState(1);
    const [message, setMessage] = useState('');
    const [quizTime, setQuizTime] = useState(0);
    const [scored, setScored] = useState([]);
    const [timeLeft, setTimeLeft] = useState([]);
    const [animation, setAnimation] = useState('');
    const [finished, setFinished] = useState(false);
    const [started, setStarted] = useState(false);
    const [timer, setTimer] = useState(null);

    const navigate = useNavigate();

    const session = useLoaderData();

    useEffect(() => {
        if (!session) {
            navigate('/login');
        }
    }, [session]);

    useEffect(() => {
        supabase.from('quizes').select('*').eq('id', id).then(async ({ data, error }) => {
            if (!data?.length) navigate('/quizes');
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
                setTimeLeft(data[0]?.questions.map((question) => -1));
            }
        });
        window.supabase = supabase;
    }, [id]);

    useEffect(() => {
        return () => setAnimation('');
    }, [current])

    useEffect(() => {
        if (started) setTimer(setInterval(() => setQuizTime((quizTime) => quizTime + 1), 1000));

        const beforeUnloadListener = (event) => {
            event.preventDefault();
            return (event.returnValue = '');
        };

        if (started && !finished) addEventListener("beforeunload", beforeUnloadListener);

        return () => {
            if (started && !finished) removeEventListener("beforeunload", beforeUnloadListener);
            if (started && finished) clearInterval(timer);
        };
    }, [finished, started]);

    useEffect(() => {
        if (finished) questions.forEach((question, index) => {
            localStorage.removeItem(`${id}-${question.id}`);
            console.log(`${id}-${question.id}`, scored[index]);
        });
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
                },
            }
            supabase.from('entries').select('*').then(console.log)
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
    }, [current, finished, questions, scored]);

    const submit = useCallback((index, time) => {
        if (index == null) return;
        if (index < questions[current - 1].scores.length && questions[current - 1].scores[index] > 0) {
            confetti();
            setAnimation('pulse');
        }
        else setAnimation('headShake');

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
    }, [questions, current, scored]);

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
                                    <div class="grid grid-cols-2 gap-2">
                                        <div>Name</div><div> <Chip variant="flat" color='primary' size="md" radius="md">{data.name}</Chip></div>
                                        <div>Questions</div><div><Chip variant="flat" color='primary' size="md" radius="md">{questions.length}</Chip></div>
                                    </div>
                                    <div className='flex flex-col justify-center'>
                                        <Button className='block' color='primary' onPress={() => setStarted(true)}>Start</Button>
                                    </div>
                                </div>
                            ) : (current <= questions.length) ? (
                                <Question quizId={id} finished={finished} key={current} length={questions.length} next={nextQuestion} index={current} submit={submit} {...questions[current - 1]} scored={scored[current - 1]} />
                            ) : (
                                <>
                                    <div className='flex justify-center flex-col content-center flex-wrap gap-6'>
                                        <div className='flex flex-col text-center text-xl font-medium'>Quiz Finished!</div>
                                        <div class="grid grid-cols-2 gap-2">
                                            <div>Score</div><div><Chip variant="flat" color='primary' size="md" radius="md">{calculateScore(scored, questions)}</Chip></div>
                                        </div>
                                        <div className='flex flex-col justify-center'>
                                            <Button className='block' color='primary' onPress={() => navigate('./report')}>View Report</Button>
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