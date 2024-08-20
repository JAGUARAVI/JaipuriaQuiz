import { useEffect, useState } from 'react'
import { useNavigate, useLoaderData, useParams } from 'react-router-dom'
import { Card, CardBody, Input, Skeleton, Switch, Tooltip, cn, Divider, Button, Textarea, DatePicker } from '@nextui-org/react'
import {now, getLocalTimeZone, parseDate, CalendarDateTime } from "@internationalized/date";
import DateTimePicker from 'react-datetime-picker'
import supabase from '../../Supabase';
import QuizPreview from '../Quiz/QuizPreview'
import Refresh from '../../Icons/Refresh.jsx'
import MarkdownEditor from '@uiw/react-md-editor'
import remarkMath from 'remark-math'
import rehypeMath from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import 'katex/dist/katex.min.css'
import './DateTime.css'

export default function Edit() {
    const { id } = useParams();

    const navigate = useNavigate();
    const session = useLoaderData();

    const [quiz, setQuiz] = useState();
    const [quizKey, setQuizKey] = useState(0);
    const [previewKey, setPreviewKey] = useState(0);
    const [current, setCurrent] = useState(-1);

    const [startTime, setStartTime] = useState(new Date());
    const [endTime, setEndTime] = useState(new Date());

    useEffect(() => {
        if (!session || session?.user?.role != 'admin') {
            navigate('/');
        }
    }, [session]);

    useEffect(() => {
        // fetch quiz from id
        supabase.from('quizzes').select('*').eq('id', id).then(({ data, error }) => {
            if (error) {
                console.log(error);
                alert('Error fetching quiz!');
                navigate('/admin/dashboard');
            } else {
                if (!data?.length) {
                    alert('Quiz not found!');
                    navigate('/admin/dashboard');
                }

                setQuiz(data[0]);
                setStartTime(new Date(data[0].start_timestamp));
                setEndTime(data[0].end_timestamp ? new Date(data[0].end_timestamp) : new Date(Date.now() + 3.1536e+12));
            }
        });
    }, [id]);

    useEffect(() => {
        setQuizKey((quizKey) => quizKey + 1);
    }, [quiz]);

    return (
        <div className='w-full min-h-[90vh] flex justify-center content-center flex-wrap'>
            <Card shadow className='min-h-[80vh]  m-4'>
                <Skeleton isLoaded={!!quiz} className='rounded-lg min-h-full'>
                    <CardBody>
                        <div className='grid grid-cols-1 md:grid-cols-2 gap-6 min-w-[80vw]'>
                            <div className='flex flex-col gap-4'>
                                <span className='text-2xl font-medium text-center w-full'>Edit Quiz</span>
                                <Input className='rounded-lg' label='Name' value={quiz?.name} onValueChange={(val) => setQuiz({ ...quiz, name: val })} />
                                <Switch
                                    color='success'
                                    isSelected={quiz?.public} onValueChange={(val) => setQuiz({ ...quiz, public: val })}
                                    classNames={{
                                        base: cn(
                                            'inline-flex flex-row-reverse w-full max-w-[100%] bg-content2 hover:bg-content3 items-center',
                                            'justify-between cursor-pointer rounded-lg gap-2 p-4 border-2 border-transparent',
                                        ),
                                        wrapper: 'p-0 h-4 overflow-visible bg-content4',
                                        thumb: cn('w-6 h-6 border-2 shadow-lg',
                                            'group-data-[hover=true]:border-success',
                                            //selected
                                            'group-data-[selected=true]:ml-6',
                                            // pressed
                                            'group-data-[pressed=true]:w-7',
                                            'group-data-[selected]:group-data-[pressed]:ml-4',
                                        ),
                                    }}
                                >
                                    <div className='flex flex-col gap-1'>
                                        <Tooltip showArrow placement='bottom' content={
                                            <div className='px-1 py-2'>
                                                <p className='text-small text-default-500'>
                                                    Public quizzes are visible to everyone in the quizzes List.
                                                </p>
                                                <p className='text-small text-default-500'>
                                                    Private quizzes are only accessable by those having the link of the quiz.
                                                </p>
                                            </div>
                                        }>
                                            <p className='text-medium'>Public Quiz</p>
                                        </Tooltip>
                                    </div>
                                </Switch>
                                <Switch
                                    color='success'
                                    isSelected={quiz?.show_answers} onValueChange={(val) => setQuiz({ ...quiz, show_answers: val })}
                                    classNames={{
                                        base: cn(
                                            'inline-flex flex-row-reverse w-full max-w-[100%] bg-content2 hover:bg-content3 items-center',
                                            'justify-between cursor-pointer rounded-lg gap-2 p-4 border-2 border-transparent',
                                        ),
                                        wrapper: 'p-0 h-4 overflow-visible bg-content4',
                                        thumb: cn('w-6 h-6 border-2 shadow-lg',
                                            'group-data-[hover=true]:border-success',
                                            //selected
                                            'group-data-[selected=true]:ml-6',
                                            // pressed
                                            'group-data-[pressed=true]:w-7',
                                            'group-data-[selected]:group-data-[pressed]:ml-4',
                                        ),
                                    }}
                                >
                                    <div className='flex flex-col gap-1'>
                                        <Tooltip showArrow placement='bottom' content={
                                            <div className='px-1 py-2'>
                                                <p className='text-small text-default-500'>
                                                     Show Correct Answers after Question Submission and in Quiz Response
                                                </p>
                                                <p className='text-small text-default-500'>
                                                    Set to false for competitions, etc.
                                                </p>
                                            </div>
                                        }>
                                            <p className='text-medium'>Show Correct Answers</p>
                                        </Tooltip>
                                    </div>
                                </Switch>                                
                                <Switch
                                    color='success'
                                    isSelected={quiz?.release_scores} onValueChange={(val) => setQuiz({ ...quiz, release_scores: val })}
                                    classNames={{
                                        base: cn(
                                            'inline-flex flex-row-reverse w-full max-w-[100%] bg-content2 hover:bg-content3 items-center',
                                            'justify-between cursor-pointer rounded-lg gap-2 p-4 border-2 border-transparent',
                                        ),
                                        wrapper: 'p-0 h-4 overflow-visible bg-content4',
                                        thumb: cn('w-6 h-6 border-2 shadow-lg',
                                            'group-data-[hover=true]:border-success',
                                            //selected
                                            'group-data-[selected=true]:ml-6',
                                            // pressed
                                            'group-data-[pressed=true]:w-7',
                                            'group-data-[selected]:group-data-[pressed]:ml-4',
                                        ),
                                    }}
                                >
                                    <div className='flex flex-col gap-1'>
                                        <Tooltip showArrow placement='bottom' content={
                                            <div className='px-1 py-2'>
                                                <p className='text-small text-default-500'>
                                                     Allow the users to view their scores.
                                                </p>
                                                <p className='text-small text-default-500'>
                                                    Set to false if you don't want to release scores.
                                                </p>
                                            </div>
                                        }>
                                            <p className='text-medium'>Release Result</p>
                                        </Tooltip>
                                    </div>
                                </Switch>                                
                                <Switch
                                    color='success'
                                    isSelected={quiz?.disallow_switching} onValueChange={(val) => setQuiz({ ...quiz, disallow_switching: val })}
                                    classNames={{
                                        base: cn(
                                            'inline-flex flex-row-reverse w-full max-w-[100%] bg-content2 hover:bg-content3 items-center',
                                            'justify-between cursor-pointer rounded-lg gap-2 p-4 border-2 border-transparent',
                                        ),
                                        wrapper: 'p-0 h-4 overflow-visible bg-content4',
                                        thumb: cn('w-6 h-6 border-2 shadow-lg',
                                            'group-data-[hover=true]:border-success',
                                            //selected
                                            'group-data-[selected=true]:ml-6',
                                            // pressed
                                            'group-data-[pressed=true]:w-7',
                                            'group-data-[selected]:group-data-[pressed]:ml-4',
                                        ),
                                    }}
                                >
                                    <div className='flex flex-col gap-1'>
                                        <Tooltip showArrow placement='bottom' content={
                                            <div className='px-1 py-2'>
                                                <p className='text-small text-default-500'>
                                                     Disallow the user to open other tabs or applications while attempting the quiz.
                                                </p>
                                                <p className='text-small text-default-500'>
                                                    Set to true for competitions, etc.
                                                </p>
                                            </div>
                                        }>
                                            <p className='text-medium'>Disallow Tab/Application Switching</p>
                                        </Tooltip>
                                    </div>
                                </Switch>
                                <Input type='number' className='rounded-lg' label='Total Quiz Time Limit' value={quiz?.quiz_time} onChange={(e) => setQuiz({ ...quiz, quiz_time: e.target.value })} />
                                {
                                    current >= 0 ? (
                                        <div className='flex flex-col gap-4'>
                                            {//<Textarea minRows={3} className='rounded-lg' label='Question' value={quiz?.questions[current]?.text} onValueChange={(val) => setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i == current ? { ...q, text: val } : q) })} />
                                            }
                                            <MarkdownEditor
                                                data-color-mode='light'
                                                preview='edit'
                                                value={quiz?.questions[current]?.text}
                                                onChange={(val) => setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i == current ? { ...q, text: val } : q) })}
                                                previewOptions={{
                                                    rehypePlugins: [rehypeMath, () => rehypeHighlight({
                                                        ignoreMissing: true,
                                                    })],
                                                    remarkPlugins: [remarkMath],
                                                }}
                                            />
                                            <Input type='number' isDisabled={!!quiz.quiz_time} isInvalid={!!quiz.quiz_time} errorMessage={quiz.quiz_time ? "Per question time limit is disabled if a total quiz time limit is used." : ""} className='rounded-lg' label='Question Time Limit' value={quiz?.questions[current]?.time} onChange={(e) => setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i == current ? { ...q, time: e.target.value } : q) })} />
                                            <div className='flex flex-col gap-4'>
                                                <div className='flex gap-4'>
                                                    <Tooltip content='Options support Markdown'><span className='text-lg font-medium text-center w-full'>Options</span></Tooltip>
                                                    <span className='text-lg font-medium text-center w-full'>Scores</span>
                                                    <span className='text-lg font-medium text-center w-full'>Delete</span>
                                                </div>

                                                {
                                                    quiz?.questions[current]?.options?.map((option, index) => (
                                                        <div className='flex gap-4' key={index}>
                                                            <Textarea minRows={1} className='rounded-lg' value={option} onValueChange={(val) => setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i == current ? { ...q, options: q.options.map((o, j) => j == index ? val : o) } : q) })} />
                                                            <Input type='number' className='rounded-lg' value={quiz?.questions[current]?.scores[index]} onValueChange={(val) => setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i == current ? { ...q, scores: q.scores.map((o, j) => j == index ? parseFloat(val) : o) } : q) })} />
                                                            <Button color='danger' variant='flat' onPress={() => {
                                                                if (window.confirm('Are you sure you want to delete this option?')) {
                                                                    setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i == current ? { ...q, options: q.options.filter((o, j) => j != index), scores: q.scores.filter((o, j) => j != index) } : q) })
                                                                }
                                                            }}>Delete</Button>
                                                        </div>
                                                    ))
                                                }
                                                <Button color='primary' variant='flat' onPress={() => setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i == current ? { ...q, options: [...q.options, ''], scores: [...q.scores, 0] } : q) })}>Add New Option</Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className='flex flex-col gap-4 my-6 md:my-0 md:min-h-[50vh] justify-center flex-wrap'>
                                            <span className='text-xl font-medium text-center w-full'>Select a question in Preview Tab to Edit</span>
                                            <span className='text-md text-center w-full'>Click on Start to select first question</span>
                                        </div>
                                    )
                                }
                                <div className='flex flex-row gap-4'>
                                    {(quiz?.questions?.length < 0 || current >= 0) &&
                                        <Button color='secondary' variant='flat' onPress={() => {
                                            setQuiz({ ...quiz, questions: [...quiz.questions, { id: Math.floor(Math.random() * 1024).toString(16), text: '', time: 0, options: [], scores: [] }] });
                                            setCurrent(quiz.questions.length);
                                        }}>Add New Question</Button>
                                    }
                                    {current != -1 &&
                                        <Button color='danger' variant='flat' onPress={() => {
                                            // ask for confirmation
                                            if (window.confirm('Are you sure you want to delete this question?')) {
                                                setQuiz({ ...quiz, questions: quiz.questions.filter((q, i) => i != current) });
                                                setCurrent(Math.max(current - 1, -1));
                                            }
                                        }
                                        }>Delete Current Question</Button>
                                    }
                                </div>
                            </div>
                            <div className='flex flex-col'>
                                <Divider className='md:hidden my-10' />
                                <div className='flex flex-row'>
                                    <span className='text-2xl font-medium text-center w-full'>Preview</span>
                                    <Button color='primary' isIconOnly variant='light' onPress={() => setPreviewKey((quizKey) => quizKey + 1)}><Refresh /></Button>
                                </div>
                                {
                                    !!quiz &&
                                    <QuizPreview key={previewKey} data={quiz} current={current} onSelectedUpdate={setCurrent} />
                                }
                                <div className='grid grid cols-2 gap-4 mt-6'>
                                    <div className='flex justify-around'>
                                        <span className='text-lg font-medium'>Start Time</span>
                                        <DateTimePicker value={startTime} onChange={setStartTime} />
                                    </div>
                                    <div className='flex justify-around'>
                                        <span className='text-lg font-medium'>End Time</span>
                                        <DateTimePicker value={endTime} onChange={setEndTime} />
                                    </div>
                                    {/*<DatePicker
                                        label="Event Date"
                                        variant="bordered"
                                        hideTimeZone
                                        showMonthAndYearPickers
                                        defaultValue={new CalendarDateTime(startTime)}
                                      />*/}
                                </div>
                                <div className='grid grid-cols-2 gap-4 mt-6'>
                                    <Button color='success' variant='flat' onPress={() => {
                                        if (window.confirm('Are you sure you want to save changes?')) {
                                            quiz.edited_at = new Date().toISOString();
                                            quiz.start_timestamp = startTime?.toISOString();
                                            quiz.end_timestamp = endTime?.toISOString();
                                            quiz.quiz_time = quiz.quiz_timer || 0;
                                            supabase.from('quizzes').update(quiz).eq('id', quiz.id).then(({ data, error }) => {
                                                if (error) {
                                                    console.log(error);
                                                    alert('Error saving quiz!');
                                                } else {
                                                    alert('Quiz saved successfully!');
                                                }
                                            });
                                        }
                                    }}>Save Changes</Button>

                                    <Button color='danger' variant='flat' onPress={() => {
                                        if (window.confirm('Are you sure you want to delete this quiz?')) {
                                            supabase.from('quizzes').delete().eq('id', quiz.id).then(({ data, error }) => {
                                                if (error) {
                                                    console.log(error);
                                                    alert('Error deleting quiz!');
                                                } else {
                                                    alert('Quiz deleted successfully!');
                                                    navigate('/admin/dashboard');
                                                }
                                            });
                                        }
                                    }}>Delete Quiz</Button>

                                    <Button color='secondary' variant='flat' onPress={() => navigate('/admin/dashboard')}>Back to Dashboard</Button>
                                </div>
                            </div>
                        </div>
                    </CardBody>
                </Skeleton>
            </Card>
        </div>
    )
}