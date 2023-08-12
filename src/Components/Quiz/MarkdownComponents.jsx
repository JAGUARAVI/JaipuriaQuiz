import { Image } from '@nextui-org/react'

export const MarkdownComponents = {
    h1: ({ node, ...props }) => <span className='text-3xl' {...props} />,
    h2: ({ node, ...props }) => <span className='text-2xl' {...props} />,
    h3: ({ node, ...props }) => <span className='text-xl' {...props} />,
    h4: ({ node, ...props }) => <span className='text-lg' {...props} />,
    h5: ({ node, ...props }) => <span className='text-base' {...props} />,
    h6: ({ node, ...props }) => <span className='text-sm' {...props} />,
    img: ({ node, ...props }) => <div className='flex justify-center content-center flex-wrap w-full'><Image radius='sm' alt='Question Image' className='max-h-[50vh]' {...props} /></div>,
    ul: ({ node, ...props }) => <ul className='list-disc ml-4' {...props}></ul>,
    ol: ({ node, ...props }) => <ol className='list-decimal ml-4' {...props}></ol>,
    p: ({ node, ...props }) => <div {...props}></div>,
    spotify: ({ node, ...props }) => <iframe className='rounded' height={200} width='100%'  {...props} src={'https://open.spotify.com/embed/track/' + props.id} allowfullscreen='' allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture' loading='lazy' />,
    youtube: ({ node, ...props }) => <iframe className='rounded' {...props} src={'https://www.youtube.com/embed/' + id} width="200" height="200" />
}