export const MarkdownComponents = {
    h1: ({ node, ...props }) => <span className='text-3xl' {...props} />,
    h2: ({ node, ...props }) => <span className='text-2xl' {...props} />,
    h3: ({ node, ...props }) => <span className='text-xl' {...props} />,
    h4: ({ node, ...props }) => <span className='text-lg' {...props} />,
    h5: ({ node, ...props }) => <span className='text-base' {...props} />,
    h6: ({ node, ...props }) => <span className='text-sm' {...props} />,
}