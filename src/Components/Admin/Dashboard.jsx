import { useEffect, useState, useMemo, useCallback } from 'react'
import { useLoaderData, useNavigate } from 'react-router-dom'
import { } from 'react-markdown'
import {
    Card, cn, Table, TableHeader, TableColumn, TableBody, TableRow, Pagination, User, Popover, PopoverContent, PopoverTrigger,
    TableCell, Input, Button, DropdownTrigger, Dropdown, DropdownMenu, DropdownItem, Chip, Skeleton, DropdownSection, Tooltip
} from '@nextui-org/react'
import supabase from '../../Supabase.js'
import PlusIcon from '../../Icons/PlusIcon.jsx'
import VerticalDotsIcon from '../../Icons/VerticalDotsIcon.jsx'
import SearchIcon from '../../Icons/SearchIcon.jsx'
import ChevronDownIcon from '../../Icons/ChevronIcon.jsx'
import Refresh from '../../Icons/Refresh.jsx'

const statusColorMap = {
    active: 'success',
    scheduled: 'secondary',
    entries_closed: 'warning',
};

const statusOptions = [
    { name: 'Active', uid: 'active' },
    { name: 'Scheduled', uid: 'scheduled' },
    { name: 'Entries Closed', uid: 'entries_closed' },
];

const INITIAL_VISIBLE_COLUMNS = ['name', 'status', 'created_at', 'questions', 'actions', 'public'];

const getStatus = (quiz) => {
    const startTime = new Date(quiz.start_timestamp);
    const endTime = new Date(quiz.end_timestamp);
    return (!(Date.now() < startTime || (!!quiz.end_timestamp && (Date.now() > endTime)))) ? 'active' : (Date.now() > startTime) ? 'entries_closed' : 'scheduled';
}

export default function Dashboard() {
    const session = useLoaderData();
    const navigate = useNavigate();

    useEffect(() => {
        if (!session || session?.user?.role != 'admin') {
            navigate('/');
        }
    }, [session]);

    const [quizes, setQuizes] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const columns = [
        { name: 'Name', uid: 'name', sortable: true, },
        { name: 'Status', uid: 'status', sortable: true, },
        { name: 'Questions', uid: 'questions', sortable: true, },
        { name: 'Public', uid: 'public', sortable: true },
        { name: 'Created At', uid: 'created_at', sortable: true, },
        { name: 'Edited At', uid: 'edited_at', sortable: true, },
        { name: 'Start Time', uid: 'start_timestamp', sortable: true, },
        { name: 'End Time', uid: 'end_timestamp', sortable: true, },
        { name: 'Actions', uid: 'actions', sortable: false, },
    ];


    const fetchQuizes = () => {
        supabase.from('quizes').select('*').then(({ data: quizes, error }) => {
            if (error) {
                console.log(error);
                setLoaded(false);
                alert('Error fetching quizes!');
                return;
            }
            quizes = quizes.map((quiz, index) => {
                quiz.key = index;
                return quiz;
            })
            setLoaded(true);
            setQuizes(quizes);
        });
    }

    useEffect(() => {
        fetchQuizes();
    }, []);

    const [filterValue, setFilterValue] = useState('');
    const [selectedKeys, setSelectedKeys] = useState(new Set([]));
    const [visibleColumns, setVisibleColumns] = useState(new Set(INITIAL_VISIBLE_COLUMNS));
    const [statusFilter, setStatusFilter] = useState('all');
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [sortDescriptor, setSortDescriptor] = useState({
        column: 'created_at',
        direction: 'descending',
    });

    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(quizes.length / rowsPerPage);

    const hasSearchFilter = Boolean(filterValue);

    const headerColumns = useMemo(() => {
        if (visibleColumns === 'all') return columns;

        return columns.filter((column) => Array.from(visibleColumns).includes(column.uid));
    }, [visibleColumns]);

    const filteredItems = useMemo(() => {
        let filteredQuizes = [...quizes];

        if (hasSearchFilter) {
            filteredQuizes = filteredQuizes.filter((quiz) =>
                quiz.name?.toLowerCase().includes(filterValue.toLowerCase()) ||
                quiz.id?.toLowerCase().includes(filterValue.toLowerCase()) ||
                quiz.created_at.toLowerCase().includes(filterValue.toLowerCase()) ||
                quiz.edited_at.toLowerCase().includes(filterValue.toLowerCase()) ||
                quiz.start_timestamp.toLowerCase().includes(filterValue.toLowerCase()) ||
                quiz.end_timestamp?.toLowerCase().includes(filterValue.toLowerCase()) ||
                quiz.questions?.some((question) => question?.text?.toLowerCase().includes(filterValue.toLowerCase())) ||
                (quiz.public ? 'Yes' : 'No').includes(filterValue.toLowerCase()),
            );
        }
        if (statusFilter !== 'all' && Array.from(statusFilter).length !== statusOptions.length) {
            filteredQuizes = filteredQuizes.filter((quiz) => Array.from(statusFilter).includes(getStatus(quiz)));
        }

        return filteredQuizes;
    }, [quizes, filterValue, statusFilter]);

    const items = useMemo(() => {
        const start = (page - 1) * rowsPerPage;
        const end = start + rowsPerPage;

        return filteredItems.slice(start, end);
    }, [page, filteredItems, rowsPerPage]);

    const sortedItems = useMemo(() => {
        const sorted = [...items].sort((a, b) => {
            const first = a[sortDescriptor.column];
            const second = b[sortDescriptor.column];
            const cmp = first < second ? -1 : first > second ? 1 : 0;

            return sortDescriptor.direction === 'descending' ? -cmp : cmp;
        });
        return sorted;
    }, [sortDescriptor, items]);

    useEffect(() => {
        setPages(Math.ceil(filteredItems.length / rowsPerPage));
    }, [filteredItems, rowsPerPage]);

    const renderCell = useCallback((quiz, columnKey) => {
        const cellValue = quiz[columnKey];
        switch (columnKey) {
            case 'name':
                return (
                    <p>
                        {cellValue}
                    </p>
                );
            case 'created_at':
            case 'start_timestamp':
            case 'end_timestamp':
            case 'edited_at':
                if (!cellValue) return <p>-</p>;
                return (
                    <div className='flex flex-col'>
                        <p className='text-bold text-small capitalize'>{new Date(cellValue).toLocaleString()}</p>
                    </div>
                );
            case 'public':
                return (
                    <Chip color={cellValue ? 'success' : 'danger'} size='sm' variant='flat'>
                        {cellValue ? 'Yes' : 'No'}
                    </Chip>
                );
            case 'questions':
                return (
                    <Chip color='primary' size='sm' variant='flat'>
                        {cellValue.length}
                    </Chip>
                );
            case 'status': {
                const status = getStatus(quiz);
                return (
                    <Chip className='capitalize' color={statusColorMap[status]} size='sm' variant='flat'>
                        {statusOptions.find((statusOption) => statusOption.uid === status)?.name}
                    </Chip>
                );
            }
            case 'actions':
                return (
                    <div className='relative flex justify-end items-center gap-2'>
                        <Dropdown>
                            <DropdownTrigger>
                                <Button isIconOnly size='sm' variant='light'>
                                    <VerticalDotsIcon className='text-default-300' />
                                </Button>
                            </DropdownTrigger>
                            <DropdownMenu closeOnSelect={false} onAction={(key) => {
                                switch (key) {
                                    case 'copy':
                                        navigator.clipboard.writeText(`${window.location.origin}/quiz/${quiz.id}`);
                                        break;
                                    case 'open':
                                        navigate(`/quiz/${quiz.id}`);
                                        break;
                                    case 'entries':
                                        navigate(`/admin/entries/${quiz.id}`);
                                        break;
                                    case 'edit':
                                        navigate(`/admin/edit/${quiz.id}`);
                                        break;
                                }
                            }} aria-label='Action'>
                                <DropdownItem key='copy'>
                                    <Popover placement='right' color='primary' showArrow={true}>
                                        <PopoverTrigger>
                                            Copy Link
                                        </PopoverTrigger>
                                        <PopoverContent>
                                            <div className='px-1 py-2 text-medium'>
                                                Link Copied
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                </DropdownItem>
                                <DropdownItem key='open'>Open Quiz</DropdownItem>
                                <DropdownItem key='entries'>View Entries</DropdownItem>
                                <DropdownItem key='edit' className='text-secondary' color='secondary'>Edit</DropdownItem>
                            </DropdownMenu>
                        </Dropdown>
                    </div>
                );
            default:
                return <p>
                    {cellValue.toString()}
                </p>;
        }
    }, []);

    const onNextPage = useCallback(() => {
        if (page < pages) {
            setPage(page + 1);
        }
    }, [page, pages]);

    const onPreviousPage = useCallback(() => {
        if (page > 1) {
            setPage(page - 1);
        }
    }, [page]);

    const onRowsPerPageChange = useCallback((e) => {
        setRowsPerPage(parseInt(e.currentKey));
        setPage(1);
    }, [rowsPerPage]);

    const onSearchChange = useCallback((value) => {
        if (value) {
            setFilterValue(value);
            setPage(1);
        } else {
            setFilterValue('');
        }
    }, []);

    const topContent = useMemo(() => {
        return (
            <div className='flex flex-col gap-4'>
                <div className='flex justify-between gap-3 items-end'>
                    <Input
                        isClearable
                        className='w-full sm:max-w-[40%]'
                        placeholder='Search'
                        size='xl'
                        startContent={<SearchIcon />}
                        value={filterValue}
                        onClear={() => setFilterValue('')}
                        onValueChange={onSearchChange}
                        aria-label='Search by name'
                    />
                    <div className='flex gap-3'>
                        <Dropdown>
                            <DropdownTrigger className='hidden sm:flex'>
                                <Button endContent={<ChevronDownIcon className='text-small' />} variant='flat'>
                                    Status
                                </Button>
                            </DropdownTrigger>
                            <DropdownMenu
                                disallowEmptySelection
                                aria-label='Table Columns'
                                closeOnSelect={false}
                                selectedKeys={statusFilter}
                                selectionMode='multiple'
                                onSelectionChange={setStatusFilter}
                            >
                                {statusOptions.map((status) => (
                                    <DropdownItem key={status.uid} className='capitalize'>
                                        {status.name}
                                    </DropdownItem>
                                ))}
                            </DropdownMenu>
                        </Dropdown>
                        <Dropdown>
                            <DropdownTrigger >
                                <Button endContent={<ChevronDownIcon className='text-small' />} variant='flat'>
                                    Columns
                                </Button>
                            </DropdownTrigger>
                            <DropdownMenu
                                disallowEmptySelection
                                aria-label='Table Columns'
                                closeOnSelect={false}
                                selectedKeys={visibleColumns}
                                selectionMode='multiple'
                                onSelectionChange={setVisibleColumns}
                            >
                                {columns.map((column) => (
                                    <DropdownItem key={column.uid} className='capitalize'>
                                        {column.name}
                                    </DropdownItem>
                                ))}
                            </DropdownMenu>
                        </Dropdown>
                        <Button color='primary' endContent={<PlusIcon />} onPress={() => navigate('/admin/dashboard/new')}>
                            Create New
                        </Button>
                    </div>
                </div>
                <div className='flex justify-between items-center'>
                    <div>
                        <span className='text-default-400 text-small'>Total {quizes.length} Quizes</span>
                        <Tooltip content='Refresh Quizes'>
                            <Button variant='flat' className='ml-2' isIconOnly aria-label='refresh' size='sm' onPress={fetchQuizes}><Refresh /></Button>
                        </Tooltip>
                    </div>
                    <label className='flex items-center text-default-400 text-small'>
                        Rows per page:&nbsp;
                        <Dropdown
                            aria-label='Select rows per page'
                        >
                            <DropdownTrigger>
                                <Button
                                    variant='flat'
                                    className='capitalize'
                                    size='sm'
                                    color='primary'
                                >
                                    {rowsPerPage}
                                </Button>
                            </DropdownTrigger>
                            <DropdownMenu
                                selectionMode='single'
                                disallowEmptySelection
                                variant='flat'
                                aria-label='Select rows per page'
                                selectedKeys={[rowsPerPage]}
                                onSelectionChange={onRowsPerPageChange}>
                                <DropdownItem key='5'>5</DropdownItem >
                                <DropdownItem key='10'>10</DropdownItem >
                                <DropdownItem key='25'>25</DropdownItem >
                                <DropdownItem key='50'>50</DropdownItem >
                            </DropdownMenu>
                        </Dropdown>
                    </label>
                </div>
            </div>
        );
    }, [
        filterValue,
        statusFilter,
        visibleColumns,
        onRowsPerPageChange,
        quizes.length,
        onSearchChange,
        hasSearchFilter,
    ]);

    const bottomContent = useMemo(() => {
        return (
            <div className='py-2 px-2 flex justify-evenly items-center'>
                {/*<span className='w-[30%] text-small text-default-400'>
                    {selectedKeys === 'all'
                        ? 'All items selected'
        : `${selectedKeys.size} of ${items.length} selected`}
                </span>
                */}
                <Pagination
                    isCompact
                    showControls
                    showShadow
                    color='primary'
                    isDisabled={hasSearchFilter}
                    page={page}
                    total={Math.max(pages, page)}
                    onChange={setPage}
                />
                {/*<div className='hidden sm:flex w-[30%] justify-end gap-2'>
                    <Button isDisabled={hasSearchFilter} size='sm' variant='flat' onPress={onPreviousPage}>
                        Previous
                    </Button>
                    <Button isDisabled={hasSearchFilter} size='sm' variant='flat' onPress={onNextPage}>
                        Next
                    </Button>
            </div>*/}
            </div>
        );
    }, [selectedKeys, items.length, page, pages, hasSearchFilter]);


    return (
        <div className='flex justify-center content-center flex-wrap min-h-[90vh]'>
            <Skeleton isLoaded={loaded} classNames={{ base: 'rounded-lg p-6' }} >
                <Table
                    aria-label='Quizes table with sorting'
                    isHeaderSticky
                    bottomContent={bottomContent}
                    bottomContentPlacement='outside'
                    classNames={{
                        base: 'max-w-[1200px] m-4',
                        wrapper: 'max-h-[382px]',
                    }}
                    /*selectedKeys={selectedKeys}
                    selectionMode='multiple'*/
                    sortDescriptor={sortDescriptor}
                    topContent={topContent}
                    topContentPlacement='outside'
                    onSelectionChange={setSelectedKeys}
                    onSortChange={setSortDescriptor}
                >
                    <TableHeader columns={headerColumns}>
                        {(column) => (
                            <TableColumn
                                key={column.uid}
                                align={column.uid === 'actions' ? 'center' : 'start'}
                                allowsSorting={column.sortable}
                            >
                                {column.name}
                            </TableColumn>
                        )}
                    </TableHeader>
                    <TableBody emptyContent={'No Quizes Found'} items={sortedItems}>
                        {(item) => (
                            <TableRow key={item.id}>
                                {(columnKey) => <TableCell>{renderCell(item, columnKey)}</TableCell>}
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Skeleton>
        </div>
    );

    /*return <>
                    <div className='flex min-h-[90vh] justify-center items-center bg-gradient-to-tr from-[#FFB457] to-[#FF705B]'>
                        <Card classNames={{ base: cn('p-7 mt-7 mx-7 dark:bg-default-100/50') }} >
                        </Card>
                    </div >
                </>


                <Table
                    aria-label='Example table with custom cells, pagination and sorting'
                    isHeaderSticky
                    bottomContent={bottomContent}
                    bottomContentPlacement='outside'
                    classNames={{
                        wrapper: 'max-h-[382px]',
                    }}
                    selectedKeys={selectedKeys}
                    selectionMode='multiple'
                    sortDescriptor={sortDescriptor}
                    topContent={topContent}
                    topContentPlacement='outside'
                    onSelectionChange={setSelectedKeys}
                    onSortChange={setSortDescriptor}
                >
                    <TableHeader columns={headerColumns}>
                        {(column) => (
                            <TableColumn
                                key={column.uid}
                                align={column.uid === 'actions' ? 'center' : 'start'}
                                allowsSorting={column.sortable}
                            >
                                {column.name}
                            </TableColumn>
                        )}
                    </TableHeader>
                    <TableBody emptyContent={'No Quizes found'} items={sortedItems}>
                        {(item) => (
                            <TableRow key={item.id}>
                                {(columnKey) => <TableCell>{renderCell(item, columnKey)}</TableCell>}
                            </TableRow>
                        )}
                    </TableBody>
                </Table>*/
}