import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

export default function WikiVideo({src, ...props}: React.ComponentProps<'video'> & {src: string}) {
  const url = useBaseUrl('/' + src);
  return <video {...props} src={url} preload="none" />;
}
