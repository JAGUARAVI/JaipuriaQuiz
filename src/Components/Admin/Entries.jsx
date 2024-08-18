import { useEffect, useState, useMemo, useCallback } from 'react'
import { useLoaderData, useNavigate, useParams } from 'react-router-dom'
import { } from 'react-markdown'
import {
    Card, cn, Table, TableHeader, TableColumn, TableBody, TableRow, Pagination, User, Popover, PopoverContent, PopoverTrigger,
    TableCell, Input, Button, DropdownTrigger, Dropdown, DropdownMenu, DropdownItem, Chip, Skeleton, DropdownSection, Tooltip, Spacer
} from '@nextui-org/react'
import supabase from '../../Supabase.js'
import PlusIcon from '../../Icons/PlusIcon.jsx'
import VerticalDotsIcon from '../../Icons/VerticalDotsIcon.jsx'
import SearchIcon from '../../Icons/SearchIcon.jsx'
import ChevronDownIcon from '../../Icons/ChevronIcon.jsx'
import Refresh from '../../Icons/Refresh.jsx'
import { msToString } from '../../time.js'
import exportFromJSON from 'export-from-json'
import Export from '../../Icons/Export.jsx'

export default function Entries() {
    const session = useLoaderData();
    const navigate = useNavigate();

    useEffect(() => {
        if (!session || session?.user?.role != 'admin') {
            navigate('/');
        }
    }, [session])

    const { id } = useParams();
    const [entries, setEntries] = useState([]);
    const [users, setUsers] = useState([]);
    const [maxScore, setMaxScore] = useState(0);
    const [quiz, setQuiz] = useState(null);

    const [filterValue, setFilterValue] = useState('');
    const [selectedKeys, setSelectedKeys] = useState(new Set([]));
    const [rowsPerPage, setRowsPerPage] = useState(25);
    const [sortDescriptor, setSortDescriptor] = useState({
        column: 'created_at',
        direction: 'descending',
    });

    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(entries.length / rowsPerPage);

    const [loaded, setLoaded] = useState(false);

    const hasSearchFilter = Boolean(filterValue);

    const fetchEntries = () => {
        supabase.from('entries').select('*').eq('quiz_id', id).then(({ data, error }) => {
            if (error) {
                console.log(error);
            } else {
                setEntries(data);
                setLoaded(true);
            }
        });

        supabase.from('users').select('*').then(({ data, error }) => {
            if (error) {
                console.log(error);
            } else {
                setUsers(data);
            }
        });

        supabase.from('quizzes').select('*').eq('id', id).then(({ data, error }) => {
            if (error) {
                console.log(error);
            } else {
                setQuiz(data[0]);
                setMaxScore(data[0]?.questions.map((question) => {
                    const max = Math.max(...question.scores);
                    if (max > 0) return max;
                    else return 0;
                }).reduce((a, b) => a + b, 0));
            }
        });
    }

    useEffect(() => {
        fetchEntries();
    }, []);

    const columns = [
        { name: 'user_id', title: 'User', sortable: true },
        { name: 'score', title: 'Score', sortable: true },
        { name: 'time', title: 'Time Taken', sortable: true },
        { name: 'created_at', title: 'Submitted On', sortable: true },
        { name: 'actions', title: 'Actions' },
    ];

    const filteredItems = useMemo(() => {
        let filtered = [...entries];
        if (hasSearchFilter) {
            filtered = filtered.filter((entry) => {
                const user = users.find((user) => user.user_id == entry.user_id)?.identity_data;
                return entry.user_id?.toLowerCase().includes(filterValue.toLowerCase()) ||
                    entry.data?.score?.toString().toLowerCase().includes(filterValue.toLowerCase()) ||
                    entry.data?.time?.toString().toLowerCase().includes(filterValue.toLowerCase()) ||
                    user?.name?.toLowerCase().includes(filterValue.toLowerCase())
                    //|| user?.email?.toLowerCase().includes(filterValue.toLowerCase()) ||
                    //user?.full_name?.toLowerCase().includes(filterValue.toLowerCase());
            });
        }

        return filtered.map((item) => {
            return {
                score: item.data.score,
                time: item.data.time,
                user_name: users.find(user => user.user_id === item.user_id)?.identity_data?.name,
                ...item,
            }
        });
    }, [entries, filterValue, users]);

    const sortedItems = useMemo(() => {
        maxScore;
        let sortCol = sortDescriptor.column;
        if (sortCol == 'user_id') sortCol = 'user_name';
        const sorted = [...filteredItems].sort((a, b) => {
            const first = a[sortCol];
            const second = b[sortCol];
            const cmp = first < second ? -1 : first > second ? 1 : 0;

            return sortDescriptor.direction === 'descending' ? -cmp : cmp;
        });
        return sorted;
    }, [sortDescriptor, filteredItems, page, maxScore]);

    const items = useMemo(() => {
        const start = (page - 1) * rowsPerPage;
        const end = start + rowsPerPage;

        return sortedItems?.slice(start, end);
    }, [page, rowsPerPage, sortedItems]);

    //useEffect(() => {
    //    console.log(sortedItems, filteredItems, items)
    //}, [sortedItems, filteredItems, items])

    useEffect(() => {
        setPages(Math.ceil(sortedItems.length / rowsPerPage));
    }, [sortedItems, rowsPerPage]);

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

    const getColor = (score) => {
        if (score >= 9 / 10) return 'success';
        if (score >= 2 / 3) return 'primary';
        if (score >= 4 / 10) return 'warning';
        return 'danger';
    };

    const renderItem = (item, key) => {
        switch (key) {
            case 'user_id':
                const user = users.find(user => user.user_id === item[key]);
                return (
                    <User
                        name={user?.identity_data?.name}
                        avatarProps={{
                            src: user?.identity_data?.avatar_url,
                        }}
                    />

                );
            case 'score':
                let score = 0;
                for (let i = 0; i < quiz?.questions?.length; i++) {
                    const questionId = item?.data?.questions[i];
                    const selected = item?.data?.scores[i];
                    score += quiz?.questions?.find((item) => item.id === questionId)?.scores[selected] ?? 0
                }
                return (
                    <Chip classNames={{ content: 'whitespace-nowrap' }} variant='flat' color={getColor(score / maxScore)}>{score} / {maxScore}</Chip>
                );
            case 'time':
                return msToString(item[key] * 1000);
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
                                //console.log(key);
                                switch (key) {
                                    case 'report':
                                        navigate(`/quiz/${id}/report/${item.user_id}`);
                                        break;
                                    case 'delete':
                                        if (window.confirm('Are you sure you want to delete this entry?')) {
                                            supabase.from('entries').delete().eq('id', item.id).then(({ data, error }) => {
                                                if (error) {
                                                    console.log(error);
                                                } else {
                                                    fetchEntries();
                                                }
                                            });
                                        }
                                        break;
                                }
                            }} aria-label='Action'>
                                <DropdownItem key='report'>View Detailed Report</DropdownItem>
                                <DropdownItem key='delete' className='text-danger' color='danger'>Delete</DropdownItem>
                            </DropdownMenu>
                        </Dropdown>
                    </div>
                );
            case 'created_at':
                return new Date(item[key]).toLocaleString();
            default:
                return item[key]?.toString();
        }
    }

    const plainTextItem = (item, key) => {
        switch (key) {
            case 'user_id':
                const user = users.find((user) => user.user_id === item.user_id);
                return user?.identity_data?.name;
            case 'time':
                return msToString(item?.data?.time * 1000);
            case 'score':
                let score = 0;
                for (let i = 0; i < quiz?.questions?.length; i++) {
                    const questionId = item?.data?.questions[i];
                    const selected = item?.data?.scores[i];
                    score += quiz?.questions?.find((item) => item.id === questionId)?.scores[selected] ?? 0
                }
                return score + " / " + maxScore;
            case 'actions':
                return '';
            case 'created_at':
                return new Date(item[key]).toLocaleString();
            default:
                return item[key]?.toString();
        }
    }

    const exportToExcel = useCallback(() => {
        const data = sortedItems.filter((entry) => {
            if (selectedKeys == 'all') return true;
            if (selectedKeys?.size === 0) return true;
            else return selectedKeys?.has(entry.id);
        }).map((entry) => {
            const returnData = {};
            columns.filter((column) => column.name != 'actions').map((column) => {
                returnData[column.title] = plainTextItem(entry, column.name);
            });
            return returnData;
        });

        data.push({ QuizData: quiz });

        exportFromJSON({ data: data, fileName: id, exportType: exportFromJSON.types.xls });

    }, [users, sortedItems, entries, selectedKeys]);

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
                        <Button color='secondary' endContent={<Export height='1.2rem' width='1.2rem' />} onPress={() => exportToExcel()}>
                            Export Data
                        </Button>
                    </div>
                </div>
                <div className='flex justify-between items-center'>
                    <div>
                        <span className='text-default-400 text-small'>Total {entries.length} Entries</span>
                        <Tooltip content='Refresh Entries'>
                            <Button variant='flat' className='ml-2' isIconOnly aria-label='refresh' size='sm' onPress={fetchEntries}><Refresh /></Button>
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
                                <DropdownItem key={5}>5</DropdownItem >
                                <DropdownItem key={10}>10</DropdownItem >
                                <DropdownItem key={25}>25</DropdownItem >
                                <DropdownItem key={50}>50</DropdownItem >
                            </DropdownMenu>
                        </Dropdown>
                    </label>
                </div>
            </div>
        );
    }, [
        filterValue,
        onRowsPerPageChange,
        entries.length,
        onSearchChange,
        hasSearchFilter,
    ]);

    return (
        <div>
            <Card classNames={{ base: cn('mt-7 mx-7 dark:bg-default-100/50') }}>
                <Skeleton isLoaded={loaded} className='p-6'>
                    {
                        quiz &&
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                            <div className='flex content-center flex-wrap justify-center'><span className='text-lg font-medium'>Quiz</span></div>
                            <div className='flex sm:block content-center flex-wrap justify-center'><Chip color='primary' size='lg' variant='flat' className='mt-2'>{quiz?.name}</Chip></div>
                            <div className='flex content-center flex-wrap justify-center'><span className='text-lg font-medium'>Questions</span></div>
                            <div className='flex sm:block content-center flex-wrap justify-center'><Chip color='primary' size='lg' variant='flat' className='mt-2'>{quiz?.questions?.length}</Chip></div>
                        </div>
                    }
                    <Spacer y={8} />
                    {
                        <>
                            <Table
                                aria-label='Quiz Entries'
                                topContent={topContent}
                                bottomContent={
                                    <div className='flex w-full justify-center'>
                                        <span className='w-[30%] text-small text-default-400'>
                                            {selectedKeys === 'all'
                                                ? 'All items selected'
                                                : `${selectedKeys.size} of ${items.length} selected`}
                                        </span>

                                        <Pagination
                                            isCompact
                                            showControls
                                            showShadow
                                            color='secondary'
                                            page={page}
                                            total={Math.max(pages, page)}
                                            onChange={(page) => setPage(page)}
                                        />

                                        <div className='hidden sm:flex w-[30%] justify-end gap-2'>
                                            <Button isDisabled={hasSearchFilter} size='sm' variant='flat' onPress={onPreviousPage}>
                                                Previous
                                            </Button>
                                            <Button isDisabled={hasSearchFilter} size='sm' variant='flat' onPress={onNextPage}>
                                                Next
                                            </Button>
                                        </div>
                                    </div>
                                }
                                selectedKeys={selectedKeys}
                                selectionMode='multiple'
                                sortDescriptor={sortDescriptor}
                                onSelectionChange={setSelectedKeys}
                                onSortChange={setSortDescriptor}
                            >
                                <TableHeader>
                                    {columns.map((column) => (
                                        <TableColumn
                                            key={column.name}
                                            name={column.name}
                                            allowsSorting={column.sortable}
                                        >
                                            {column.title}
                                        </TableColumn>
                                    ))}
                                </TableHeader>
                                <TableBody items={items}>
                                    {(item, index) => (
                                        <TableRow key={index}>
                                            {(columnKey) => <TableCell>{renderItem(item, columnKey)}</TableCell>}
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </>
                    }
                    <Spacer y={4} />
                    <Button color='secondary' variant='flat' onPress={() => navigate('/admin/dashboard')}>Back to Dashboard</Button>
                </Skeleton>
            </Card>
        </div>
    )
}