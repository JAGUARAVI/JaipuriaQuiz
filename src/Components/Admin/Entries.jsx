import { useEffect, useState, useMemo, useCallback } from 'react'
import { useLoaderData, useNavigate, useParams } from 'react-router-dom'
import { } from 'react-markdown'
import {
    Card, cn, Table, TableHeader, TableColumn, TableBody, TableRow, Pagination, User, Popover, PopoverContent, PopoverTrigger,
    TableCell, Input, Button, DropdownTrigger, Dropdown, DropdownMenu, DropdownItem, Chip, Skeleton, DropdownSection, Tooltip, Spacer
} from '@nextui-org/react'
import supabase from '../../Supabase.js'
import PlusIcon from "../../Icons/PlusIcon.jsx"
import VerticalDotsIcon from "../../Icons/VerticalDotsIcon.jsx"
import SearchIcon from "../../Icons/SearchIcon.jsx"
import ChevronDownIcon from "../../Icons/ChevronIcon.jsx"
import Refresh from '../../Icons/Refresh.jsx'
import { msToString } from '../../time.js'
import exportFromJSON from 'export-from-json'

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

    const [filterValue, setFilterValue] = useState("");
    const [selectedKeys, setSelectedKeys] = useState(new Set([]));
    const [rowsPerPage, setRowsPerPage] = useState(25);
    const [sortDescriptor, setSortDescriptor] = useState({
        column: "created_at",
        direction: "descending",
    });

    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(entries.length / rowsPerPage);

    const hasSearchFilter = Boolean(filterValue);

    const fetchEntries = () => {
        supabase.from('entries').select('*').eq('quiz_id', id).then(({ data, error }) => {
            if (error) {
                console.log(error);
            } else {
                setEntries(data);
            }
        });

        supabase.from('users').select('*').then(({ data, error }) => {
            if (error) {
                console.log(error);
            } else {
                setUsers(data);
            }
        });
    }

    useEffect(() => {
        fetchEntries();

        supabase.from('quizes').select('*').eq('id', id).then(({ data, error }) => {
            if (error) {
                console.log(error);
            } else {
                setMaxScore(data[0]?.questions.map((question) => {
                    const max = Math.max(...question.scores);
                    if (max > 0) return max;
                    else return 0;
                }).reduce((a, b) => a + b, 0));
            }
        });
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
                    user?.name?.toLowerCase().includes(filterValue.toLowerCase()) ||
                    user?.email?.toLowerCase().includes(filterValue.toLowerCase()) ||
                    user?.full_name?.toLowerCase().includes(filterValue.toLowerCase());
            });
        }

        return filtered;
    }, [entries, filterValue]);

    const items = useMemo(() => {
        const start = (page - 1) * rowsPerPage;
        const end = start + rowsPerPage;

        return filteredItems?.slice(start, end).map((item) => {
            return {
                score: item.data.score,
                time: item.data.time,
                ...item,
            }
        });
    }, [page, rowsPerPage, filteredItems]);

    const sortedItems = useMemo(() => {
        const sorted = [...items].sort((a, b) => {
            const first = a[sortDescriptor.column];
            const second = b[sortDescriptor.column];
            const cmp = first < second ? -1 : first > second ? 1 : 0;

            return sortDescriptor.direction === "descending" ? -cmp : cmp;
        });
        return sorted;
    }, [sortDescriptor, items, page]);

    useEffect(() => {
        setPages(Math.ceil(filteredItems.length / rowsPerPage));
    }, [filteredItems, rowsPerPage]);

    const onRowsPerPageChange = useCallback((e) => {
        setRowsPerPage(parseInt(e.currentKey));
        setPage(1);
    }, [rowsPerPage]);

    const onSearchChange = useCallback((value) => {
        if (value) {
            setFilterValue(value);
            setPage(1);
        } else {
            setFilterValue("");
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
                return (
                    <Chip classNames={{ content: 'whitespace-nowrap' }} variant='flat' color={getColor(item[key] / maxScore)}>{item[key]} / {maxScore}</Chip>
                );
            case 'time':
                return msToString(item[key] * 1000);
            case 'actions':
                return (
                    <div className="relative flex justify-end items-center gap-2">
                        <Dropdown>
                            <DropdownTrigger>
                                <Button isIconOnly size="sm" variant="light">
                                    <VerticalDotsIcon className="text-default-300" />
                                </Button>
                            </DropdownTrigger>
                            <DropdownMenu closeOnSelect={false} onAction={(key) => {
                                console.log(key);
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
                                <DropdownItem key='delete' className="text-danger" color="danger">Delete</DropdownItem>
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
                return item?.data?.score;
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
            <div className="flex flex-col gap-4">
                <div className="flex justify-between gap-3 items-end">
                    <Input
                        isClearable
                        className="w-full sm:max-w-[40%]"
                        placeholder="Search"
                        size='xl'
                        startContent={<SearchIcon />}
                        value={filterValue}
                        onClear={() => setFilterValue("")}
                        onValueChange={onSearchChange}
                        aria-label="Search by name"
                    />
                    <div className="flex gap-3">
                        <Dropdown>
                            <DropdownTrigger className="hidden sm:flex">
                                <Button endContent={<ChevronDownIcon className="text-small" />} variant="flat">
                                    Status
                                </Button>
                            </DropdownTrigger>
                        </Dropdown>
                        <Dropdown>
                            <DropdownTrigger >
                                <Button endContent={<ChevronDownIcon className="text-small" />} variant="flat">
                                    Columns
                                </Button>
                            </DropdownTrigger>
                        </Dropdown>
                        <Button color="secondary" endContent={<svg xmlns="http://www.w3.org/2000/svg" width="1.25em" height="1.25em" viewBox="0 0 24 24"><g fill="none" fillRule="evenodd"><path d="M24 0v24H0V0h24ZM12.593 23.258l-.011.002l-.071.035l-.02.004l-.014-.004l-.071-.035c-.01-.004-.019-.001-.024.005l-.004.01l-.017.428l.005.02l.01.013l.104.074l.015.004l.012-.004l.104-.074l.012-.016l.004-.017l-.017-.427c-.002-.01-.009-.017-.017-.018Zm.265-.113l-.013.002l-.185.093l-.01.01l-.003.011l.018.43l.005.012l.008.007l.201.093c.012.004.023 0 .029-.008l.004-.014l-.034-.614c-.003-.012-.01-.02-.02-.022Zm-.715.002a.023.023 0 0 0-.027.006l-.006.014l-.034.614c0 .012.007.02.017.024l.015-.002l.201-.093l.01-.008l.004-.011l.017-.43l-.003-.012l-.01-.01l-.184-.092Z"></path><path fill="currentColor" d="M13.586 2a2 2 0 0 1 1.284.467l.13.119L19.414 7a2 2 0 0 1 .578 1.238l.008.176V12h-2v-2h-4.5a1.5 1.5 0 0 1-1.493-1.356L12 8.5V4H6v16h6v2H6a2 2 0 0 1-1.995-1.85L4 20V4a2 2 0 0 1 1.85-1.995L6 2h7.586Zm5.121 12.464l2.828 2.829a1 1 0 0 1 0 1.414l-2.828 2.828a1 1 0 1 1-1.414-1.414L18.414 19H14a1 1 0 1 1 0-2h4.414l-1.121-1.121a1 1 0 0 1 1.414-1.415ZM14 4.414V8h3.586L14 4.414Z"></path></g></svg>} onPress={() => exportToExcel()}>
                            Export Data
                        </Button>
                    </div>
                </div>
                <div className="flex justify-between items-center">
                    <div>
                        <span className="text-default-400 text-small">Total {entries.length} Entries</span>
                        <Tooltip content="Refresh Quizes">
                            <Button variant='flat' className='ml-2' isIconOnly aria-label='refresh' size='sm' onPress={fetchEntries}><Refresh /></Button>
                        </Tooltip>
                    </div>
                    <label className="flex items-center text-default-400 text-small">
                        Rows per page:&nbsp;
                        <Dropdown
                            aria-label="Select rows per page"
                        >
                            <DropdownTrigger>
                                <Button
                                    variant="flat"
                                    className="capitalize"
                                    size='sm'
                                    color='primary'
                                >
                                    {rowsPerPage}
                                </Button>
                            </DropdownTrigger>
                            <DropdownMenu
                                selectionMode="single"
                                disallowEmptySelection
                                variant="flat"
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
                <Skeleton isLoaded={entries.length > 0} className='p-6'>
                    {
                        entries?.length &&
                        <>
                            <Table
                                aria-label='Quiz Entries'
                                topContent={topContent}
                                bottomContent={
                                    <div className="flex w-full justify-center">
                                        <span className="w-[30%] text-small text-default-400">
                                            {selectedKeys === "all"
                                                ? "All items selected"
                                                : `${selectedKeys.size} of ${items.length} selected`}
                                        </span>

                                        <Pagination
                                            isCompact
                                            showControls
                                            showShadow
                                            color="secondary"
                                            page={page}
                                            total={Math.max(pages, page)}
                                            onChange={(page) => setPage(page)}
                                        />

                                        <div className="hidden sm:flex w-[30%] justify-end gap-2">
                                            <Button isDisabled={hasSearchFilter} size="sm" variant="flat" onPress={onPreviousPage}>
                                                Previous
                                            </Button>
                                            <Button isDisabled={hasSearchFilter} size="sm" variant="flat" onPress={onNextPage}>
                                                Next
                                            </Button>
                                        </div>
                                    </div>
                                }
                                selectedKeys={selectedKeys}
                                selectionMode="multiple"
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
                                <TableBody items={sortedItems}>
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