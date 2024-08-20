import { useEffect, useState, useMemo, useCallback } from 'react'
import { useLoaderData, useNavigate, useParams } from 'react-router-dom'
import { } from 'react-markdown'
import {
	Card, CardBody, cn, Table, TableHeader, TableColumn, TableBody, TableRow, Pagination, User, Popover, PopoverContent, PopoverTrigger,
	TableCell, Input, Button, DropdownTrigger, Dropdown, DropdownMenu, DropdownItem, Chip, Skeleton, DropdownSection, Tooltip, Avatar, AvatarGroup, Spacer, Badge
} from '@nextui-org/react'
import supabase from '../../Supabase.js'
import PlusIcon from '../../Icons/PlusIcon.jsx'
import VerticalDotsIcon from '../../Icons/VerticalDotsIcon.jsx'
import SearchIcon from '../../Icons/SearchIcon.jsx'
import ChevronDownIcon from '../../Icons/ChevronIcon.jsx'
import Refresh from '../../Icons/Refresh.jsx'

export default function Realtime() {
	const { id } = useParams();
	
	const session = useLoaderData();
	const navigate = useNavigate();

	useEffect(() => {
		if (!session || session?.user?.role != 'admin') {
			navigate('/');
		}
	}, [session]);

	const [quizzes, setQuizzes] = useState([]);
	const [users, setUsers] = useState([]);
	const [loaded, setLoaded] = useState(false);
	const [clients, setClients] = useState({});
	const [intervals, setIntervals] = useState({});
	const [tick, setTick] = useState(0);
	const [filteredClients, setFilteredClients] = useState([]);

	const fetchData = () => {
		supabase.from('quizzes').select('*').then(({ data: quizzes, error }) => {
			if (error) {
				console.log(error);
				setLoaded(false);
				alert('Error fetching quizzes!');
				return;
			}
			quizzes = quizzes.map((quiz, index) => {
				quiz.key = index;
				return quiz;
			})
			setQuizzes(quizzes);
		});

		return supabase.from('users').select('*').then(({ data, error }) => {
			if (error) {
				console.log(error);
			} else {
				setUsers(data);
				//console.log(data);
			}
			return data;
		});
	}
	
	useEffect(() => {
		const channel = supabase.channel('quizzes');
		(async () => {
			const userData = await fetchData();

			//console.log(channel)
			channel.subscribe((status) => {
				if (status === 'SUBSCRIBED') {
						channel.send({
						type: 'broadcast',
						event: 'ping',
						payload: {},
					});
				}
			});

			channel.on("broadcast", { event: "pong" }, (payload) => {
				console.log(payload);
				const uid = payload.payload.user_id + '-' + payload.payload.quiz_id;
				setClients((clients) => {
					let switches = clients?.[uid]?.tab_switches || 0;
					clients[uid] = payload.payload || {};
					clients[uid].tab_switches = clients?.[uid]?.tab_switches || switches;
					clients[uid].last_update = Date.now();
					clients[uid].user = userData.find((user) => user.user_id == payload.payload.user_id);
					return clients;
				});
			})

			channel.on("broadcast", {event: "tab-switch"}, (payload) => {
				const uid = payload.payload.user_id + '-' + payload.payload.quiz_id;
				setClients((clients) => {
					if (!clients[uid]) {
						clients[uid] = {};
						clients[uid].user = userData.find((user) => user.user_id == payload.payload.user_id);
						clients[uid].last_update = Date.now();
					}
					clients[uid].tab_switches = payload.payload.switches;
					return clients;
				});
			});
			
		})();

		setLoaded(true);
		return () => {
			//supabase.removeChannel(channel)
		}
	}, []);

	useEffect(() => {
		if (window.Worker) {
			const newWorker = new Worker(new URL('/timerWorker.js', import.meta.url));
			
			newWorker.postMessage({ action: 'start' });

			newWorker.onmessage = function (e) {
				if (e.data === 'tick') {
					setTick((tick) => {
						if ((tick + 1) % 5 === 0) {
							Object.keys(clients).filter((key) => Date.now() - clients[key].last_update > 60000).map((key) => delete clients[key]);
							
							setFilteredClients(Object.keys(clients).filter((key) => Date.now() - clients[key].last_update < 15000).map((key) => clients[key]));
						}
						return tick + 1;
					})
				}
			};

			return () => {
				newWorker.postMessage({ action: 'stop' });
				newWorker.terminate();
			};
		}
	}, []);
	
	return (
		<div className='flex justify-center content-center flex-wrap min-h-[90vh]'>
			<Skeleton isLoaded={loaded} classNames={{ base: 'rounded-lg p-6' }}>
				<div className="grid grid-cols-2 gap-4">
					<Card>
						<CardBody>
							<p>Live Users</p>
							<p className="text-xl">{filteredClients.length}</p>
							<Spacer y={2}/>
					  	</CardBody>
					</Card>
					<Card>
					  	<CardBody>
							<p>Live Users</p>
							<p className="text-xl">{filteredClients.length}</p>
					  	</CardBody>
					</Card>
				</div>
				<Spacer y={10}/>
				<div>
					<div className="mb-5"><p className="text-xl">Live Users</p></div>
					<div className="min-h-[50vh] grid grid-cols-6 gap-4 p-2 overflow-auto">
						{
							filteredClients
							  .sort((a, b) => b.tab_switches - a.tab_switches)
							  .map((client, index) => 
								<Tooltip key={index} content={client?.user?.identity_data.name}>
									<div className="items-center">
										<Badge content={client?.tab_switches || "0"} color="danger" shape="circle">
											<Avatar 
									  			isBordered 
									  			radius="full" 
									  			src={client?.user?.identity_data.avatar_url || "https://avatar.iran.liara.run/public/10"} 
											/>
								  		</Badge>
									</div>
								</Tooltip>
							  )
						}
					</div>
				</div>
			</Skeleton>
		</div>
	);
}