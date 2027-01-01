const MessageSkeleton = () => {
	return (
		<div className='space-y-3 my-4 animate-pulse'>
			<div className='flex items-end gap-2'>
				<div className='w-7 h-7 rounded-full bg-elevated shrink-0'></div>
				<div className='space-y-1'>
					<div className='h-9 w-48 rounded-2xl bg-elevated'></div>
					<div className='h-9 w-36 rounded-2xl rounded-bl-sm bg-elevated'></div>
				</div>
			</div>
			<div className='flex items-end justify-end'>
				<div className='h-9 w-44 rounded-2xl rounded-br-sm bg-elevated'></div>
			</div>
		</div>
	);
};
export default MessageSkeleton;
