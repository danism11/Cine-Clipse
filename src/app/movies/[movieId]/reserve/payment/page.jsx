import { protectPage } from "@/lib/access";
import Payment from './Payment'

const page = async () => {
  await protectPage();
  return (
    <>
    <Payment />
    </>
  )
}

export default page;
