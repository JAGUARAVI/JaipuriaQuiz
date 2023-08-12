import { useRef, useState, useEffect, useCallback } from 'react'
import { RadioGroup, Button, cn, useRadio, VisuallyHidden, Spacer } from '@nextui-org/react'
import { CountdownCircleTimer } from 'react-countdown-circle-timer'
import { MarkdownComponents } from '../Quiz/MarkdownComponents.jsx'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeMath from 'rehype-katex'
import remarkDirective from 'remark-directive'
import remarkDirectiveRehype from 'remark-directive-rehype'
import { msToString } from '../../time.js'
import 'katex/dist/katex.min.css'
import rehypeHighlight from 'rehype-highlight'

const CustomRadio = (props) => {
    const {
        Component,
        children,
        isSelected,
        description,
        getBaseProps,
        getWrapperProps,
        getInputProps,
        getLabelProps,
        getLabelWrapperProps,
        getControlProps,
    } = useRadio(props);

    return (
        <Component
            {...getBaseProps()}
            className={cn(
                'group inline-flex items-center hover:bg-content2 tap-highlight-transparent',
                'w-[100%] md:min-w-[300px] cursor-pointer border-2 rounded-lg gap-4 p-4',
                'data-[selected=true]:' + props.color.length ? props.color : 'border-primary',
                props.color
            )}
        >
            <VisuallyHidden>
                <input {...getInputProps()} />
            </VisuallyHidden>
            <span {...getWrapperProps()}>
                <span {...getControlProps()} />
            </span>
            <div {...getLabelWrapperProps()}>
                {children && (
                    <div className='text-small text-foreground opacity-70' {...getLabelProps()}><ReactMarkdown children={children} components={MarkdownComponents} remarkPlugins={[remarkMath]} rehypePlugins={[rehypeMath, () => rehypeHighlight({
                        ignoreMissing: true,
                    })]} /></div>
                )}
            </div>
        </Component>
    );
};

const renderTime = ({ remainingTime }) => {
    return (
        <div className='items-center flex-col'>
            <div className='text-lg font-medium'>{msToString(remainingTime * 1000)}</div>
        </div>
    );
};

export default function Question({ quizId, id, text, options, submit, index, scores, scored, next, length, time, finished, storeInLocalStorage = true }) {
    const radio = useRef();

    const [value, setValue] = useState(scored == -1 ? null : scored);
    const [timer, setTimer] = useState(time);
    const [renderTimer, setRenderTimer] = useState(false);
    const [timeoutId, setTimeoutId] = useState(null);

    const customSubmit = useCallback((value) => {
        if (value == null && options.length) return;
        else submit(value ?? 1, timer);
    }, [submit, time, timer]);

    const beforeUnloadListener = useCallback((event) => {
        if (!renderTimer) return; // Prevent stale data from being saved
        event?.preventDefault();
        event.returnValue = '';
        if (storeInLocalStorage) localStorage.setItem(quizId + '-' + id, JSON.stringify({ id, index, value, timer }));
        return '';
    }, [timer, value, id, index, quizId, renderTimer, scored]);

    useEffect(() => {
        if (scored == -1) {
            addEventListener('beforeunload', beforeUnloadListener);
        }

        return () => {
            removeEventListener('beforeunload', beforeUnloadListener);
        }
    }, [scored]);

    useEffect(() => {
        if (timeoutId) clearTimeout(timeoutId);

        if (scored == -1) {
            setTimeoutId(setTimeout(() => beforeUnloadListener({ preventDefault: () => { }, returnValue: 0 }), 1000));
        }
    }, [timer, beforeUnloadListener]);

    useEffect(() => {
        if (scored == -1) {
            const data = (storeInLocalStorage) ? JSON.parse(localStorage.getItem(quizId + '-' + id)) : null;
            if (data && data.id == id) {
                setValue(data.value);
                setTimer(data.timer);
            }
        }
        setRenderTimer(true);
    }, [scored]);

    useEffect(() => {
        if (renderTimer) {
            setRenderTimer(false);
            setTimer(time);
            setTimeout(() => setRenderTimer(true), 100);
        }
    }, [time]);

    return (
        <div className='grid gap-4 justify-center grid-cols-1'>
            <div className='flex  w-full'>
                <div className='inline-flex w-[2.5rem] h-[2.5rem] leading-[2.5rem] rounded-md justify-center mr-4 text-lg font-medium text-[hsl(var(--nextui-default-800))] bg-[hsl(var(--nextui-default-200))]' >{index}</div>
                <div className='inline-flex flex-col w-full'>
                    <ReactMarkdown skipHtml={false} children={text} components={MarkdownComponents} remarkPlugins={[remarkMath, remarkDirective, remarkDirectiveRehype]} rehypePlugins={[rehypeMath, () => rehypeHighlight({
                        ignoreMissing: true,
                    })]} />
                </div>
                {!!time &&
                    <div className='inline-flex float-right mt-[-12px]'>
                        {renderTimer &&
                            <CountdownCircleTimer
                                duration={time}
                                size={80}
                                strokeWidth={8}
                                initialRemainingTime={scored == scores.length ? 0 : timer}
                                onUpdate={setTimer}
                                isPlaying={scored == -1}
                                colors={['#0077ff', '#0077ff', '#ff3300']}
                                colorsTime={[10, 5, 0]}
                                onComplete={() => { submit(value ?? options.length, 0); return { shouldRepeat: false } }}
                            >
                                {renderTime}
                            </CountdownCircleTimer>
                        }
                    </div>
                }
            </div>

            <RadioGroup value={value} ref={radio} aria-label='question' classNames={
                { base: 'justify-center', label: 'text-xl font-medium mb-3', description: cn((scored == -1 ? '' : scored == scores?.length ? 'text-[hsl(var(--nextui-warning-600))]' : scores[scored] > 0 ? 'text-[hsl(var(--nextui-success-600))]' : 'text-[hsl(var(--nextui-danger-600))]'), 'text-base font-medium') }
            } onValueChange={(value) => scored == -1 ? setValue(value) : null} color={scored == -1 ? 'primary' : (scores[scored] > 0 ? 'success' : 'danger')} disableAnimation={scored != -1} description={scored == -1 ? '' : scored == scores.length ? 'Time Over' : scores[scored] > 0 ? 'Correct Answer' : 'Wrong Answer'}>
                <div className='grid gap-4 grid-cols-1 sm:grid-cols-2 justify-center'>
                    {
                        options.map((option, index) =>
                            <CustomRadio color={scored == -1 ? '' : scores[index] > 0 ? 'border-[hsl(var(--nextui-success-500))]' : scored == index ? 'border-[hsl(var(--nextui-danger-500))]' : ''} key={index} value={index}>{option}</CustomRadio>)
                    }
                </div>
            </RadioGroup>
            <div>
                <Button color={scored == -1 ? 'primary' : scored == scores.length ? 'warning' : (scores[scored] > 0 ? 'success' : 'danger')} onPress={() => scored == -1 ? customSubmit(value) : next()} size='lg' radius='sm'>
                    {
                        scored == -1 ? 'Submit' : (finished ? 'See Results' : 'Next Question')
                    }
                </Button>
            </div>
        </div>
    )
}