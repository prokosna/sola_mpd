export type ResourceRequest = {
	params: URLSearchParams;
};

export type ResourceResponse =
	| {
			status: 200;
			body: Uint8Array;
			contentType: string;
			cacheControl: string;
	  }
	| { status: 204 | 400 | 404 | 500; cacheControl: string };

export type ResourceHandler = (
	request: ResourceRequest,
) => Promise<ResourceResponse>;

export interface ResourceServer {
	handle: (name: string, handler: ResourceHandler) => void;
}
