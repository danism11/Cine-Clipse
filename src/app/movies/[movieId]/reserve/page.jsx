import { protectPage } from "@/lib/access";
import Reserve from './Reserve'

const page = async () => {
  await protectPage();
  return (
    <>
    <Reserve />
    </>
  )
}

export default page;
