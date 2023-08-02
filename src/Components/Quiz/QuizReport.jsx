import { useEffect, useState, useRef, useCallback } from 'react'
import { Card, Pagination, cn, Skeleton, Chip, Button, PaginationItem, PaginationItemType, PaginationCursor } from '@nextui-org/react'
import { useParams, useNavigate, useLoaderData } from 'react-router-dom'
import { MarkdownComponents } from './MarkdownComponents.jsx'
import ReactMarkdown from 'react-markdown'
import confetti from 'canvas-confetti'
import Question from '../Question/Question.jsx'
import Placeholder from '../Question/Placeholder.jsx'
import supabase from '../../Supabase.js'

export default function QuizReport() {
    const { id } = useParams();

    const navigate = useNavigate();

    const session = useLoaderData();

    useEffect(() => {
        if (!session) {
            navigate('/login');
        }
    }, [session]);

    const [data, setData] = useState({});
    const [questions, setQuestions] = useState([]);
    const [entry, setEntry] = useState({});

    useEffect(() => {
        supabase.from('quizes').select('*').eq('id', id).then(async ({ data, error }) => {
            if (!data?.length) navigate('/quizes');
            if (error) {
                console.log(error);
                alert('Error fetching quiz!\nPlease try again later');
                navigate('/quizes');
            } else {
                setData(data[0]);
                setQuestions(data[0]?.questions);
            }
        });
        supabase.from('entries').select('*').eq('quiz_id', id).eq('user_id', session.user.id).then(({ data, error }) => {
            if (error) {
                console.log(error);
                alert('Error fetching entry!\nPlease try again later');
                navigate('/quizes');
            } else {
                if (!data?.length) {
                    navigate('/quiz/' + id);
                    return;
                }
                setEntry(data[0]);
            }
        });
    }, []);

    return (
        <div className="quiz">
            lol
        </div>
    )
}