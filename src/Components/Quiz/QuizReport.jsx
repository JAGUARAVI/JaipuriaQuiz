import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { Card, Pagination, cn, Skeleton, Chip, Button, Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, Image, Spacer, User } from '@nextui-org/react'
import { useParams, useNavigate, useLoaderData } from 'react-router-dom'
import { MarkdownComponents } from './MarkdownComponents.jsx'
import ReactMarkdown from 'react-markdown'
import confetti from 'canvas-confetti'
import Question from '../Question/Question.jsx'
import Placeholder from '../Question/Placeholder.jsx'
import supabase from '../../Supabase.js'
import remarkMath from 'remark-math'
import rehypeMath from 'rehype-katex'
import { msToString } from '../../time.js'
import rehypeHighlight from 'rehype-highlight'
import remarkDirective from 'remark-directive'
import remarkDirectiveRehype from 'remark-directive-rehype'

export default function QuizReport() {
    const { id, user } = useParams();
    const [userData, setUserData] = useState({});

    const navigate = useNavigate();

    const session = useLoaderData();

    useEffect(() => {
        if (!session) {
            navigate('/login');
        }

        if (user && session.user.id !== user && session.user.role !== 'admin') {
            navigate('/quizzes');
        }
    }, [session]);
    const [data, setData] = useState({});
    const [questions, setQuestions] = useState([]);
    const [entry, setEntry] = useState({});
    const [score, setScore] = useState(0);
    const [maxScore, setMaxScore] = useState(0);
    const [sortDescriptor, setSortDescriptor] = useState({
        column: 'index',
        direction: 'ascending',
    });
    const [page, setPage] = useState(1);
    const rowsPerPage = 10;
    const getKeyValue = useCallback((item, columnKey) => {
        if (columnKey === 'index') {
            return questions.indexOf(item) + 1;
        }
        if (columnKey === 'question') {
            return item.text || 'N/A';
        }
        if (columnKey === 'score') {
            const max = Math.max(...item?.scores, 0);
            return `${item?.scores[entry?.data?.scores[entry?.data?.questions.indexOf(item.id)]] ?? 0} / ${max}`;
        }
        if (columnKey === 'answer') {
            return item.options[entry?.data?.scores[entry?.data?.questions.indexOf(item.id)]];
        }
        if (columnKey === 'correct') {
            const max = Math.max(...item?.scores, 0);
            return item.options[item.scores.indexOf(max)];
        }
    }, [questions, entry]);

    const renderItem = (item, key) => {
        switch (key) {
            case 'question':
            case 'answer':
            case 'correct':
                return <ReactMarkdown children={item[key]} remarkPlugins={[remarkMath, remarkDirective, remarkDirectiveRehype]} rehypePlugins={[rehypeMath, () => rehypeHighlight({
                    ignoreMissing: true,
                })]} components={{
                    spotify: ({ node, ...props }) => <iframe className='rounded' width='70%'  {...props} src={'https://open.spotify.com/embed/track/' + props.id} height={100} allowfullscreen='' allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture' loading='lazy' />,
                    img: ({ node, ...props }) => <Image {...props} radius='sm' className='max-w-[10vw] max-h-[15vh]' />,
                }} />
            case 'score':
                const [score, max] = item[key].split(' / ');
                return <Chip classNames={{ content: 'whitespace-nowrap' }} variant='flat' color={getColor(score, max)}>{item[key]}</Chip>
            default:
                return item[key];
        }
    }

    const pages = useMemo(() => Math.ceil(questions.length / rowsPerPage), [questions]);

    const items = useMemo(() => {
        const start = (page - 1) * rowsPerPage;
        const end = start + rowsPerPage;

        return questions?.slice(start, end).map((item) => {
            return {
                id: item.id,
                index: getKeyValue(item, 'index'),
                question: getKeyValue(item, 'question'),
                score: getKeyValue(item, 'score'),
                answer: getKeyValue(item, 'answer'),
                correct: getKeyValue(item, 'correct'),
            };
        });
    }, [page, entry]);

    useEffect(() => {
        supabase.from('quizzes').select('*').eq('id', id).then(async ({ data, error }) => {
            if (!data?.length) navigate('/quizzes');
            if (error) {
                console.log(error);
                alert('Error fetching quiz!\nPlease try again later');
                navigate('/quizzes');
            } else {
                if (!data[0].release_scores && session.user.role !== 'admin') {
                    alert('The results of this quiz have not been released yet!');
                    navigate('/quizzes')
                }
                setData(data[0]);
                setQuestions(data[0]?.questions);
                let maxScore = 0;
                for (let i = 0; i < data[0]?.questions?.length; i++) {
                    let max = 0;
                    for (let j = 0; j < data[0]?.questions[i]?.scores?.length; j++) {
                        if (data[0]?.questions[i]?.scores[j] > max) {
                            max = data[0]?.questions[i]?.scores[j];
                        }
                    }
                    maxScore += max;
                }
                setMaxScore(maxScore);
            }
        });
        supabase.from('entries').select('*').eq('quiz_id', id).eq('user_id', user ?? session.user.id).then(({ data, error }) => {
            if (error) {
                console.log(error);
                alert('Error fetching entry!\nPlease try again later');
                navigate('/quizzes');
            } else {
                if (!data?.length) {
                    navigate('/quiz/' + id);
                    return;
                }
                setEntry(data[0]);
            }
        });

        if (user) {
            supabase.from('users').select('*').eq('user_id', user).then(({ data, error }) => {
                if (error) {
                    console.log(error);
                    alert('Error fetching user!\nPlease try again later');
                    navigate('/quizzes');
                } else {
                    setUserData(data[0]);
                }
            });
        }
    }, []);

    useEffect(() => {
        let score = 0;
        for (let i = 0; !!entry && i < questions?.length; i++) {
            const questionId = entry.data.questions[i];
            const selected = entry.data.scores[i];
            score += questions.find((item) => item.id === questionId)?.scores[selected] ?? 0
        }
        setScore(score);
    }, [entry])

    const getColor = (score) => {
        if (score >= 8 / 10) return 'success';
        if (score >= 6 / 10) return 'primary';
        if (score >= 4 / 10) return 'warning';
        return 'danger';
    }

    const correctQuestions = useMemo(() => {
        return entry?.data?.scores.filter((score, index) => questions.find((q) => q.id === entry?.data?.questions[index])?.scores[score] > 0);
    }, [questions, entry]);

    const sortedItems = useMemo(() => {
        const sorted = [...items].sort((a, b) => {
            const first = a[sortDescriptor.column];
            const second = b[sortDescriptor.column];
            const cmp = first < second ? -1 : first > second ? 1 : 0;

            return sortDescriptor.direction === 'descending' ? -cmp : cmp;
        });
        return sorted;
    }, [sortDescriptor, items]);

    return (
        <div className='quiz'>
            <Card classNames={{ base: cn('mt-7 mx-7 dark:bg-default-100/50') }}>
                <Skeleton isLoaded={!!entry} className='p-7'>
                    <div className='grid grid-cols-2 gap-4'>
                        <div className='grid grid-cols-2 gap-4'>
                            {
                                user &&
                                <>
                                    <div className='flex content-center flex-wrap justify-center'><span className='text-lg font-medium'>User</span></div>
                                    <div>
                                        <User
                                            name={userData?.identity_data?.name}
                                            avatarProps={{
                                                src: userData?.identity_data?.avatar_url,
                                            }}
                                        />
                                    </div>
                                </>

                            }
                            <div className='flex content-center flex-wrap justify-center'><span className='text-lg font-medium'>Quiz</span></div>
                            <Chip color='primary' size='lg' variant='flat' className='mt-2'>{data?.name}</Chip>
                            <div className='flex content-center flex-wrap justify-center'><span className='text-lg font-medium'>Score</span></div>
                            <Chip color={getColor(entry?.data?.score / maxScore)} size='lg' variant='flat' className='mt-2'>{score} / {maxScore}</Chip>
                        </div>
                        <div className='grid grid-cols-2 gap-4'>
                            <div className='flex content-center flex-wrap justify-center'><span className='text-lg font-medium'>Time Taken</span></div>
                            <Chip color='secondary' size='lg' variant='flat' className='mt-2'>{msToString(entry?.data?.time * 1000) || '-'}</Chip>
                            <div className='flex content-center flex-wrap justify-center'><span className='text-lg font-medium'>Correct Questions</span></div>
                            <Chip color={getColor(correctQuestions?.length / questions?.length)} size='lg' variant='flat' className='mt-2'>{correctQuestions?.length} / {questions.length}</Chip>
                        </div>
                    </div>
                    {entry &&
                        <>
                            <Spacer y={10} />
                            <Table
                                aria-label='Table with report data.'
                                bottomContent={
                                    <div className='flex w-full justify-center'>
                                        <Pagination
                                            isCompact
                                            showControls
                                            showShadow
                                            color='secondary'
                                            page={page}
                                            total={Math.max(pages, page)}
                                            onChange={(page) => setPage(page)}
                                        />
                                    </div>
                                }
                                sortDescriptor={sortDescriptor}
                                onSortChange={setSortDescriptor}
                                classNames={{
                                    wrapper: 'min-h-[222px]',
                                }}
                            >
                                <TableHeader>
                                    <TableColumn key='index' align='center' allowsSorting>Index</TableColumn>
                                    <TableColumn key='score' align='center' allowsSorting allowsResizing>Score</TableColumn>
                                    <TableColumn key='question' align='start' allowsResizing>Question</TableColumn>
                                    <TableColumn key='answer' align='start' allowsResizing>Your Answer</TableColumn>
                                    <TableColumn key='correct' align='start' allowsResizing>Correct Answer</TableColumn>
                                </TableHeader>
                                <TableBody items={sortedItems}>
                                    {(item) => (
                                        <TableRow key={item.name}>
                                            {(columnKey) => <TableCell>{renderItem(item, columnKey)}</TableCell>}
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </>
                    }
                </Skeleton>
            </Card>
        </div>
    )
}