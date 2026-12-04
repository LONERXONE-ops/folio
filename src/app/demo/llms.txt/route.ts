import { GET as usernameLlmsGet } from "@/app/[username]/llms.txt/route";

export async function GET(request: Request) {
  return usernameLlmsGet(request, { params: Promise.resolve({ username: "demo" }) });
}
