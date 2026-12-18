import { protectPage } from "@/lib/access";
import Bills from './Bills'

const page = async () => {
  await protectPage();
  return (
    <>
        <Bills />
    </>
  )
}

export default page
