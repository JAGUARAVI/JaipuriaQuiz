import { useRef, useState, useEffect } from 'react';
import { RadioGroup, Button, cn, useRadio, VisuallyHidden, Spacer, Skeleton } from '@nextui-org/react';
import ReactMarkdown from 'react-markdown'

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
                'min-w-[300px] max-w-[400px] cursor-pointer border-2 rounded-lg gap-4 p-4'
            )}
        >
            <VisuallyHidden>
                <input {...getInputProps()} />
            </VisuallyHidden>
            <span {...getWrapperProps()}>
                <span {...getControlProps()} />
            </span>
            <div {...getLabelWrapperProps()}>
                {children && <span {...getLabelProps()}>{children}</span>}
                {description && (
                    <span className='text-small text-foreground opacity-70 break-words'><ReactMarkdown children={description} /></span>
                )}
            </div>
        </Component>
    );
};

export default function Placeholder() {
    return (
        <div className='grid gap-4 justify-center grid-cols-1'>
            <div>
                <Skeleton className='rounded-lg inline-flex'>
                    <div className='inline-flex w-[2.5rem] h-[2.5rem] leading-[2.5rem] rounded-md justify-center text-lg font-medium text-[hsl(var(--nextui-default-800))] bg-[hsl(var(--nextui-default-200))]'>0</div>
                </Skeleton>
                <Spacer x={4} className='inline-flex' />
                <Skeleton className='rounded-lg inline-flex leading-[2.5rem] '>
                    <span className='text-lg'>Placeholder</span>
                </Skeleton>
            </div>

            <RadioGroup aria-label='question' classNames={{ base: 'justify-center', label: 'text-xl font-medium mb-3' }}>
                <div className='grid gap-4 grid-cols-1 sm:grid-cols-2 justify-center'>
                    <Skeleton className='rounded-lg'><CustomRadio value={0}>Placeholder</CustomRadio></Skeleton>
                    <Skeleton className='rounded-lg'><CustomRadio value={1}>Placeholder</CustomRadio></Skeleton>
                    <Skeleton className='rounded-lg'><CustomRadio value={2}>Placeholder</CustomRadio></Skeleton>
                    <Skeleton className='rounded-lg'><CustomRadio value={3}>Placeholder</CustomRadio></Skeleton>
                </div>
            </RadioGroup>
            <div>
                <Skeleton className='rounded-lg inline-flex'>
                    <Button color={'default'} size='lg' radius='sm'>
                        Placeholder
                    </Button>
                </Skeleton>
            </div>
        </div>
    )
}