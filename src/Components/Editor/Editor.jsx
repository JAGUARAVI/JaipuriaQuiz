import { useState } from 'react'
import { Textarea } from '@nextui-org/react'
import { useNavigate, useLoaderData, useParams } from 'react-router-dom'

export default function Editor({ value, onValueChange, disabled = false, description = 'Enter Question', minRows = 5, maxRows = 10, size = 'lg' }) {
    const [value, setValue] = useState(value);

    useState(() => {
        onValueChange(value);
    }, [value]);

    return <>
        <Textarea value={value} disabled={disabled} onValueChange={setValue} minRows={minRows} maxRows={maxRows} size={size} />
    </>
}