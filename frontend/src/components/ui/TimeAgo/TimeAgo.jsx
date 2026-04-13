import React, { useEffect, useState } from "react";
import { timeAgo } from "../../../utils/helpers";

const TimeAgo = React.memo(({ ts }) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return <>{timeAgo(now, ts)}</>;
});

export default TimeAgo;
