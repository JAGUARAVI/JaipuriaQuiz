import { useEffect, useState, useRef, useCallback } from 'react'
import { Card, Pagination, cn, Skeleton, Chip, Button } from '@nextui-org/react'
import { useNavigate, useLoaderData } from 'react-router-dom'
import { MarkdownComponents } from './MarkdownComponents.jsx'
import ReactMarkdown from 'react-markdown'
import confetti from 'canvas-confetti'
import Question from '../Question/Question.jsx'
import Placeholder from '../Question/Placeholder.jsx'
import 'animate.css'

export default function QuizPreview({ data: quizData, onSelectedUpdate, current: currentQuestion }) {
    const [data, setData] = useState({});
    const [questions, setQuestions] = useState([]);
    const [current, setCurrent] = useState(1);
    const [message, setMessage] = useState('');
    const [scored, setScored] = useState([]);
    const [timeLeft, setTimeLeft] = useState([]);
    const [animation, setAnimation] = useState('');
    const [finished, setFinished] = useState(false);
    const [started, setStarted] = useState(false);

    const navigate = useNavigate();

    const session = useLoaderData();

    useEffect(() => {
        if (!session) {
            navigate('/login');
        }
    }, [session]);

    useEffect(() => {
        console.log(quizData);
        setData(quizData);
        setQuestions(quizData?.questions);
        setScored(quizData?.questions?.map(() => -1));
        setTimeLeft(quizData?.questions?.map((question) => -1));
    }, [quizData]);

    const submit = useCallback((index, time) => {
        if (index == null) return;
        if (index < questions[current - 1]?.scores?.length && questions[current - 1]?.scores[index] > 0) {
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
    }, [questions, current, scored])

    useEffect(() => {
        if (started) onSelectedUpdate(current - 1);
        else onSelectedUpdate(-1);
        return () => setAnimation('');
    }, [current, started, onSelectedUpdate])

    useEffect(() => {
        const beforeUnloadListener = (event) => {
            event.preventDefault();
            return (event.returnValue = '');
        };

        if (started && !finished) addEventListener("beforeunload", beforeUnloadListener);

        return () => {
            if (started && !finished) removeEventListener("beforeunload", beforeUnloadListener);
        };
    }, [finished, started]);

    useEffect(() => {
        if (finished) questions.forEach((question, index) => {
            localStorage.removeItem(`fakeId-${question.id}`);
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
    }, [current, finished, questions, scored]);

    return (
        <div className='flex rounded-lg justify-center items-center bg-gradient-to-tr from-[#FFB457] to-[#FF705B]'>
            <div>
                <Card classNames={{ base: cn('p-7 mt-7 mx-7 dark:bg-default-100/50', animation.length ? 'animate__animated animate__' + animation : '') }}>
                    <div className='max-w-[800px] min-w-[25vw]'>
                        {
                            (message.length) ? (
                                <div className='flex justify-center'>
                                    <div className='flex flex-col text-center'><ReactMarkdown children={message} components={MarkdownComponents} /></div>
                                </div>
                            ) : (!started) ? (
                                <div className='flex justify-center flex-col content-center flex-wrap gap-6'>
                                    <div className='flex flex-col text-center text-xl font-medium'>Ready to Start Quiz?</div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>Name</div><div> <Chip variant="flat" color='primary' size="md" radius="md">{data.name}</Chip></div>
                                        <div>Questions</div><div><Chip variant="flat" color='primary' size="md" radius="md">{questions.length}</Chip></div>
                                    </div>
                                    <div className='flex flex-col justify-center'>
                                        <Button className='block' color='primary' onPress={() => setStarted(true)}>Start</Button>
                                    </div>
                                </div>
                            ) : (current <= questions.length) ? (
                                <Question storeInLocalStorage={false} quizId={'fakeId'} finished={finished} key={current} length={questions.length} next={nextQuestion} index={current} submit={submit} {...questions[current - 1]} scored={scored[current - 1]} />
                            ) : (
                                <>Quiz Over<br />Score: {calculateScore(scored, questions)}</>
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